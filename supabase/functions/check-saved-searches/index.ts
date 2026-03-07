/**
 * check-saved-searches — Supabase Edge Function (scheduled)
 *
 * Schedule (Supabase Dashboard → Edge Functions → Schedule):
 *   Recommended cron: "0 */4 * * *"  (every 4 hours)
 *   The function applies per-user frequency gating internally.
 *
 * Alert engine logic per saved search:
 *  1. Frequency gate: skip if not yet due (based on alert_frequency + last_checked_at)
 *  2. Re-run home-search with structured params (or fallback to search_query text)
 *  3. Compare returned place_ids against saved_search_seen_listings
 *  4. Insert newly-seen listings
 *  5. If new listings: create alert events (email + in_app), send email, create notification
 *  6. Update last_checked_at (always) and last_alert_sent_at (only when new matches found)
 *
 * Frequency thresholds:
 *   instant → Pro only, 4 hours
 *   daily   → Pro only, 24 hours
 *   weekly  → all plans, 168 hours (7 days)
 *
 * Required env vars:
 *   SUPABASE_URL              (auto-provided)
 *   SUPABASE_SERVICE_ROLE_KEY (auto-provided)
 *   RESEND_API_KEY            — from https://resend.com (emails skipped if unset)
 *   APP_URL                   — public app URL (default: https://livifyhome.com)
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL    = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY     = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY  = Deno.env.get("RESEND_API_KEY");
const APP_URL         = Deno.env.get("APP_URL") ?? "https://livifyhome.com";
const HOME_SEARCH_URL = `${SUPABASE_URL}/functions/v1/home-search`;

// Hours between checks per frequency setting
const FREQUENCY_HOURS: Record<string, number> = {
  instant: 4,
  daily:   24,
  weekly:  168,
};

// Frequency settings only available to Pro users
const PRO_ONLY_FREQUENCIES = new Set(["instant", "daily"]);

interface SearchParams {
  query: string | null;
  city: string | null;
  state: string | null;
  radius_miles: number | null;
  budget: number | null;
  beds: number | null;
  baths: number | null;
  lifestyle_tags: string[];
  sort_mode: string | null;
}

interface SavedSearchRow {
  id: string;
  user_id: string;
  search_query: string;
  search_params: SearchParams | null;
  alert_frequency: string;
  last_checked_at: string | null;
  last_alert_sent_at: string | null;
  city: string | null;
  state: string | null;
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
    .select(
      "id, user_id, search_query, search_params, alert_frequency, last_checked_at, last_alert_sent_at, city, state",
    );

  if (searchErr) {
    console.error("[check-saved-searches] DB error loading searches:", searchErr.message);
    return new Response(JSON.stringify({ ok: false, error: searchErr.message }), { status: 500 });
  }
  if (!searches || searches.length === 0) {
    return new Response(JSON.stringify({ ok: true, processed: 0 }), { status: 200 });
  }

  // ── 2. Load subscription plans for all affected users ─────────────────────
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
    const profile = planMap.get(search.user_id);
    const isPro   = profile?.subscription_plan === "pro"
                 && profile?.subscription_status === "active";

    const frequency = search.alert_frequency ?? "weekly";

    // Downgrade Pro-only frequencies to weekly for free users
    const effectiveFrequency = (!isPro && PRO_ONLY_FREQUENCIES.has(frequency))
      ? "weekly"
      : frequency;

    const thresholdHours = FREQUENCY_HOURS[effectiveFrequency] ?? 168;

    // Frequency gate: skip if checked too recently
    if (search.last_checked_at) {
      const hoursSince = (now.getTime() - new Date(search.last_checked_at).getTime()) / 36e5;
      if (hoursSince < thresholdHours) continue;
    }

    processed++;

    // ── 3a. Build the search payload ────────────────────────────────────────
    const params = search.search_params;
    const queryText = params?.query || search.search_query;
    const radiusMiles = params?.radius_miles ?? 20;

    // ── 3b. Run the search ──────────────────────────────────────────────────
    let listings: any[] = [];
    try {
      const resp = await fetch(HOME_SEARCH_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${SERVICE_KEY}`,
        },
        body: JSON.stringify({ query: queryText, radius_miles: radiusMiles }),
      });
      const body = await resp.json();
      listings = (body.listings ?? []).slice(0, 40); // cap at 40 for cost control
    } catch (e: any) {
      console.error(`[check-saved-searches] home-search failed for ${search.id}:`, e.message);
      // Still update last_checked_at so we don't hammer a failing search
      await supabase
        .from("saved_searches")
        .update({ last_checked_at: now.toISOString() })
        .eq("id", search.id);
      continue;
    }

    // ── 3c. Deduplicate against already-seen listings ────────────────────────
    const returnedPlaceIds: string[] = listings
      .map((l: any) => l.place_id)
      .filter(Boolean);

    let newPlaceIds: string[] = [];

    if (returnedPlaceIds.length > 0) {
      const { data: seenRows } = await supabase
        .from("saved_search_seen_listings")
        .select("place_id")
        .eq("saved_search_id", search.id)
        .in("place_id", returnedPlaceIds);

      const seenSet = new Set((seenRows ?? []).map((r: any) => r.place_id));
      newPlaceIds = returnedPlaceIds.filter(pid => !seenSet.has(pid));

      // Update last_seen_at for already-seen listings
      const seenIds = returnedPlaceIds.filter(pid => seenSet.has(pid));
      if (seenIds.length > 0) {
        await supabase
          .from("saved_search_seen_listings")
          .update({ last_seen_at: now.toISOString() })
          .eq("saved_search_id", search.id)
          .in("place_id", seenIds);
      }

      // Insert new listings into seen table
      if (newPlaceIds.length > 0) {
        await supabase
          .from("saved_search_seen_listings")
          .insert(
            newPlaceIds.map(pid => ({
              saved_search_id: search.id,
              place_id: pid,
              first_seen_at: now.toISOString(),
              last_seen_at: now.toISOString(),
            })),
          );
      }
    }

    // ── 3d. Update last_checked_at ───────────────────────────────────────────
    await supabase
      .from("saved_searches")
      .update({ last_checked_at: now.toISOString() })
      .eq("id", search.id);

    // Only proceed with alerts if there are new listings
    if (newPlaceIds.length === 0) continue;

    const newListings = listings.filter((l: any) => newPlaceIds.includes(l.place_id));

    // ── 3e. Resolve user email ───────────────────────────────────────────────
    let userEmail: string | undefined;
    try {
      const { data: authUser } = await supabase.auth.admin.getUserById(search.user_id);
      userEmail = authUser?.user?.email;
    } catch (e: any) {
      console.error(`[check-saved-searches] Could not resolve email for user ${search.user_id}:`, e.message);
    }

    // ── 3f. Check email preferences ──────────────────────────────────────────
    let alertsEnabled = true;
    try {
      const { data: prefs } = await supabase
        .from("email_preferences")
        .select("saved_search_alerts_enabled")
        .eq("user_id", search.user_id)
        .single();
      if (prefs) alertsEnabled = prefs.saved_search_alerts_enabled ?? true;
    } catch { /* no prefs row → default enabled */ }

    // ── 3g. Create alert events ──────────────────────────────────────────────
    // Email alert event
    if (userEmail && alertsEnabled) {
      await supabase.from("saved_search_alert_events").insert({
        saved_search_id: search.id,
        user_id: search.user_id,
        new_count: newPlaceIds.length,
        listing_ids: newPlaceIds,
        sent_at: now.toISOString(),
        delivery_type: "email",
      });

      await sendAlertEmail(userEmail, search, newListings, newPlaceIds.length, isPro);
      alerted++;
    }

    // In-app notification (always, regardless of email opt-out)
    await supabase.from("saved_search_alert_events").insert({
      saved_search_id: search.id,
      user_id: search.user_id,
      new_count: newPlaceIds.length,
      listing_ids: newPlaceIds,
      sent_at: now.toISOString(),
      delivery_type: "in_app",
    });

    const locationLabel = search.city
      ? [search.city, search.state].filter(Boolean).join(", ")
      : "your area";

    await supabase.from("in_app_notifications").insert({
      user_id: search.user_id,
      title: `${newPlaceIds.length} new ${newPlaceIds.length === 1 ? "apartment" : "apartments"} found`,
      body: `${newPlaceIds.length} new ${newPlaceIds.length === 1 ? "listing matches" : "listings match"} your saved search in ${locationLabel}.`,
      link: "/saved-searches",
    });

    // ── 3h. Update last_alert_sent_at ────────────────────────────────────────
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

// ── Email helper ───────────────────────────────────────────────────────────
async function sendAlertEmail(
  email: string,
  search: SavedSearchRow,
  newListings: any[],
  newCount: number,
  isPro: boolean,
) {
  if (!RESEND_API_KEY) {
    console.log(`[check-saved-searches] RESEND_API_KEY not set — skipping email to ${email}`);
    return;
  }

  const locationLabel = search.city
    ? [search.city, search.state].filter(Boolean).join(", ")
    : "your area";

  const subject = `${newCount} new ${newCount === 1 ? "apartment" : "apartments"} match your ${locationLabel} search`;

  const cadenceNote = isPro
    ? "You're on Pro — we check every few hours for new matches."
    : "You're on the Free plan — we send weekly digests. Upgrade to Pro for faster alerts.";

  const previewListings = newListings.slice(0, 5);

  const listingCards = previewListings.map(l => {
    const photoUrl = l.photos?.[0]
      ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${l.photos[0]}&key=PLACEHOLDER`
      : null;
    const rent = l.estimated_rent ?? "Rent unavailable";
    const title = l.title ?? "Apartment";
    const address = l.address ?? "";
    const deepLink = `${APP_URL}/property-details?place_id=${encodeURIComponent(l.place_id ?? "")}`;

    return `
      <div style="margin-bottom:16px;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">
        ${photoUrl ? `<img src="${photoUrl}" alt="${escapeHtml(title)}" style="width:100%;height:160px;object-fit:cover;display:block" />` : ""}
        <div style="padding:12px 16px">
          <p style="margin:0;font-weight:600;font-size:15px">${escapeHtml(title)}</p>
          ${address ? `<p style="margin:4px 0 0;font-size:13px;color:#6b7280">${escapeHtml(address)}</p>` : ""}
          <p style="margin:6px 0 0;font-size:14px;color:#111827;font-weight:500">${escapeHtml(rent)}</p>
          <a href="${deepLink}" style="display:inline-block;margin-top:10px;background:#6366f1;color:#fff;padding:7px 14px;border-radius:6px;text-decoration:none;font-size:13px;font-weight:600">
            View in LivifyHome
          </a>
        </div>
      </div>`;
  }).join("");

  const htmlBody = `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;color:#111827">
  <!-- Header -->
  <div style="background:#6366f1;padding:20px 24px;border-radius:8px 8px 0 0">
    <h2 style="color:#fff;margin:0;font-size:18px">
      🔔 ${escapeHtml(subject)}
    </h2>
  </div>

  <!-- Body -->
  <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
    <p style="margin:0 0 20px;color:#374151">
      We found <strong>${newCount} new ${newCount === 1 ? "listing" : "listings"}</strong> matching:
      <strong>${escapeHtml(search.search_params?.query ?? search.search_query)}</strong>
    </p>

    <!-- Listing cards -->
    ${listingCards}

    <!-- CTA -->
    <div style="text-align:center;margin:24px 0 0">
      <a href="${APP_URL}/saved-searches" style="display:inline-block;background:#6366f1;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">
        View All Results
      </a>
    </div>

    <!-- Cadence note -->
    <p style="margin:20px 0 0;font-size:13px;color:#9ca3af">${cadenceNote}</p>

    <!-- Footer links -->
    <div style="margin-top:16px;padding-top:16px;border-top:1px solid #e5e7eb;font-size:12px;color:#9ca3af">
      <a href="${APP_URL}/saved-searches" style="color:#6366f1;text-decoration:none">Edit this alert</a>
      &nbsp;&middot;&nbsp;
      <a href="${APP_URL}/settings?tab=notifications" style="color:#6366f1;text-decoration:none">Pause alerts</a>
      &nbsp;&middot;&nbsp;
      <a href="${APP_URL}/settings?tab=notifications&unsubscribe=1" style="color:#6366f1;text-decoration:none">Unsubscribe</a>
    </div>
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
        subject,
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
