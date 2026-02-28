/**
 * check-saved-searches — Supabase Edge Function
 *
 * Runs on a schedule (configure in Supabase Dashboard → Edge Functions → Schedule)
 * Recommended cron: "0 * * * *"  (every hour)
 *
 * For each saved search the function:
 *  1. Applies frequency gate: Free users → 7-day cadence, Pro users → 1-hour cadence
 *  2. Calls the home-search edge function to get current matching listings
 *  3. If listings found → sends an email alert via Resend
 *  4. Updates last_alert_sent_at so the next run respects the cadence
 *
 * Required environment variables (set in Supabase Dashboard → Settings → Edge Functions):
 *  - SUPABASE_URL            (auto-provided)
 *  - SUPABASE_SERVICE_ROLE_KEY (auto-provided)
 *  - RESEND_API_KEY          — obtain from https://resend.com; if unset, emails are skipped
 *  - APP_URL                 — public URL of the app (e.g. https://livifyhome.com)
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL   = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY    = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const APP_URL        = Deno.env.get("APP_URL") ?? "https://livifyhome.com";
const HOME_SEARCH_URL = `${SUPABASE_URL}/functions/v1/home-search`;

const FREE_THRESHOLD_HOURS = 168;  // 7 days
const PRO_THRESHOLD_HOURS  = 1;

interface SavedSearchRow {
  id: string;
  user_id: string;
  search_query: string;
  city: string | null;
  state: string | null;
  max_budget: number | null;
  bedrooms: number | null;
  pet_friendly: boolean;
  last_alert_sent_at: string | null;
}

interface ProfileRow {
  user_id: string;
  subscription_plan: string | null;
  subscription_status: string | null;
}

Deno.serve(async (_req) => {
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false },
  });

  const now = new Date();

  // ── 1. Load all saved searches ────────────────────────────────────────────
  const { data: searches, error: searchErr } = await supabase
    .from("saved_searches")
    .select("id, user_id, search_query, city, state, max_budget, bedrooms, pet_friendly, last_alert_sent_at");

  if (searchErr) {
    console.error("[check-saved-searches] Failed to load saved searches:", searchErr.message);
    return new Response(JSON.stringify({ ok: false, error: searchErr.message }), { status: 500 });
  }

  if (!searches || searches.length === 0) {
    return new Response(JSON.stringify({ ok: true, processed: 0 }), { status: 200 });
  }

  // ── 2. Load subscription plans for all affected users in one query ────────
  const userIds = [...new Set((searches as SavedSearchRow[]).map(s => s.user_id))];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, subscription_plan, subscription_status")
    .in("user_id", userIds);

  const planMap = new Map<string, ProfileRow>();
  for (const p of (profiles as ProfileRow[]) ?? []) {
    planMap.set(p.user_id, p);
  }

  // ── 3. Process each search ────────────────────────────────────────────────
  let processed = 0;
  let alerted   = 0;

  for (const search of searches as SavedSearchRow[]) {
    const profile  = planMap.get(search.user_id);
    const isPro    = profile?.subscription_plan === "pro"
                  && profile?.subscription_status === "active";
    const threshold = isPro ? PRO_THRESHOLD_HOURS : FREE_THRESHOLD_HOURS;

    // Frequency gate
    if (search.last_alert_sent_at) {
      const hoursSince = (now.getTime() - new Date(search.last_alert_sent_at).getTime()) / 36e5;
      if (hoursSince < threshold) continue;
    }

    processed++;

    // ── 3a. Run the search ──────────────────────────────────────────────────
    let listings: any[] = [];
    try {
      const resp = await fetch(HOME_SEARCH_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${SERVICE_KEY}`,
        },
        body: JSON.stringify({ query: search.search_query }),
      });
      const body = await resp.json();
      listings = body.listings ?? [];
    } catch (e: any) {
      console.error(`[check-saved-searches] home-search call failed for search ${search.id}:`, e.message);
      continue;
    }

    if (!listings.length) continue;

    // ── 3b. Resolve user email ──────────────────────────────────────────────
    let userEmail: string | undefined;
    try {
      const { data: authUser } = await supabase.auth.admin.getUserById(search.user_id);
      userEmail = authUser?.user?.email;
    } catch (e: any) {
      console.error(`[check-saved-searches] Could not resolve email for user ${search.user_id}:`, e.message);
    }

    // ── 3c. Send email ──────────────────────────────────────────────────────
    if (userEmail) {
      await sendAlertEmail(userEmail, search, listings, isPro);
      alerted++;
    }

    // ── 3d. Update last_alert_sent_at ───────────────────────────────────────
    await supabase
      .from("saved_searches")
      .update({ last_alert_sent_at: now.toISOString() })
      .eq("id", search.id);
  }

  console.log(`[check-saved-searches] done — processed: ${processed}, alerted: ${alerted}`);
  return new Response(
    JSON.stringify({ ok: true, processed, alerted }),
    { headers: { "Content-Type": "application/json" } },
  );
});

// ── Email helper ──────────────────────────────────────────────────────────────
async function sendAlertEmail(
  email: string,
  search: SavedSearchRow,
  listings: any[],
  isPro: boolean,
) {
  if (!RESEND_API_KEY) {
    console.log(
      `[check-saved-searches] RESEND_API_KEY not set — skipping email to ${email}`,
    );
    return;
  }

  const cadenceNote = isPro
    ? "You're on Pro — we check hourly for new matches."
    : "You're on the Free plan — we send weekly digests. Upgrade to Pro for hourly alerts.";

  const propertyList = listings.slice(0, 5)
    .map(l => `• ${l.title ?? "Property"} — ${l.estimated_rent ?? "Rent N/A"}${l.address ? `\n  ${l.address}` : ""}`)
    .join("\n\n");

  const searchUrl = `${APP_URL}/home-finder`;

  const textBody = [
    `Hi there!`,
    ``,
    `We found new homes matching your saved search:`,
    `"${search.search_query}"`,
    ``,
    `Top matches:`,
    ``,
    propertyList,
    ``,
    `View all results: ${searchUrl}`,
    ``,
    cadenceNote,
    ``,
    `— The LivifyHome Team`,
    ``,
    `To manage your saved searches, visit: ${APP_URL}/saved-searches`,
  ].join("\n");

  const htmlBody = `
<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#1a1a1a">
  <div style="background:#6366f1;padding:20px 24px;border-radius:8px 8px 0 0">
    <h2 style="color:#fff;margin:0;font-size:18px">🔔 New homes match your search</h2>
  </div>
  <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
    <p style="margin:0 0 16px">We found homes matching: <strong>${escapeHtml(search.search_query)}</strong></p>
    <div style="background:#f9fafb;border-radius:6px;padding:16px;margin-bottom:20px">
      ${listings.slice(0, 5).map(l => `
        <div style="margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid #e5e7eb;last-child:border:none">
          <p style="margin:0;font-weight:600">${escapeHtml(l.title ?? "Property")}</p>
          <p style="margin:4px 0 0;color:#6b7280;font-size:14px">${escapeHtml(l.estimated_rent ?? "Rent N/A")}${l.address ? ` &middot; ${escapeHtml(l.address)}` : ""}</p>
        </div>`).join("")}
    </div>
    <a href="${searchUrl}" style="display:inline-block;background:#6366f1;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600">
      View All Results
    </a>
    <p style="margin:20px 0 0;font-size:13px;color:#9ca3af">${cadenceNote}</p>
    <p style="margin:8px 0 0;font-size:13px;color:#9ca3af">
      <a href="${APP_URL}/saved-searches" style="color:#6366f1">Manage saved searches</a>
    </p>
  </div>
</div>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "LivifyHome Alerts <alerts@livifyhome.com>",
        to: [email],
        subject: "New homes match your search 🔔",
        text: textBody,
        html: htmlBody,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`[check-saved-searches] Resend error for ${email}:`, body);
    }
  } catch (e: any) {
    console.error(`[check-saved-searches] Failed to send email to ${email}:`, e.message);
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
