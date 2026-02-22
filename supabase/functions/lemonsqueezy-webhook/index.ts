import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function verifySignature(rawBody: string, signatureHeader: string, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(rawBody));
  const computed = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  return computed === signatureHeader;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const webhookSecret = Deno.env.get("LEMONSQUEEZY_WEBHOOK_SECRET");
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const rawBody = await req.text();
    
    // Verify webhook signature
    const signature = req.headers.get("x-signature");
    if (webhookSecret && signature) {
      const valid = await verifySignature(rawBody, signature, webhookSecret);
      if (!valid) {
        console.error("Invalid webhook signature");
        return new Response(JSON.stringify({ error: "Invalid signature" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else if (webhookSecret && !signature) {
      console.error("Missing signature header");
      return new Response(JSON.stringify({ error: "Missing signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = JSON.parse(rawBody);
    const eventName = body?.meta?.event_name;
    const data = body?.data;
    const attrs = data?.attributes;
    const meta = body?.meta;

    console.log("Lemon Squeezy webhook:", eventName);

    // Extract user_id from custom data if available
    const customData = meta?.custom_data || attrs?.first_order_item?.custom_data || {};
    const userId = customData?.user_id;
    const customerEmail = attrs?.user_email || attrs?.customer_email;
    const subscriptionId = String(data?.id || "");
    const customerId = String(attrs?.customer_id || "");

    // Insert billing event for audit
    await supabase.from("billing_events").insert({
      event_type: eventName,
      payload: body,
      user_id: userId || null,
      subscription_id: subscriptionId || null,
      customer_id: customerId || null,
      processed: false,
    });

    // Find the user profile
    let profileMatch: { user_id: string } | null = null;
    if (userId) {
      const { data: p } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("user_id", userId)
        .single();
      profileMatch = p;
    }
    if (!profileMatch && customerEmail) {
      // Fallback: match by email via auth.users
      const { data: authData } = await supabase.auth.admin.listUsers();
      const authUser = authData?.users?.find((u: any) => u.email === customerEmail);
      if (authUser) {
        const { data: p } = await supabase
          .from("profiles")
          .select("user_id")
          .eq("user_id", authUser.id)
          .single();
        profileMatch = p;
      }
    }

    if (!profileMatch) {
      console.warn("Could not match webhook to user. userId:", userId, "email:", customerEmail);
      // Mark event as processed anyway
      return new Response(JSON.stringify({ received: true, matched: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const targetUserId = profileMatch.user_id;
    const renewsAt = attrs?.renews_at || attrs?.ends_at;
    const periodEnd = renewsAt ? new Date(renewsAt).toISOString() : null;

    switch (eventName) {
      case "subscription_created":
      case "subscription_updated":
      case "subscription_payment_success": {
        const status = attrs?.status; // active, paused, past_due, cancelled, expired
        const isActive = status === "active" || status === "on_trial";
        await supabase
          .from("profiles")
          .update({
            subscription_plan: isActive ? "pro" : "free",
            subscription_status: isActive ? "active" : status || "inactive",
            lemonsqueezy_customer_id: customerId,
            lemonsqueezy_subscription_id: subscriptionId,
            current_period_end: periodEnd,
            subscription_renewal_date: periodEnd ? periodEnd.split("T")[0] : null,
            pro_since: isActive ? new Date().toISOString() : null,
          })
          .eq("user_id", targetUserId);
        break;
      }
      case "subscription_cancelled":
      case "subscription_expired": {
        await supabase
          .from("profiles")
          .update({
            subscription_plan: "free",
            subscription_status: "inactive",
          })
          .eq("user_id", targetUserId);
        break;
      }
      case "subscription_payment_failed": {
        await supabase
          .from("profiles")
          .update({ subscription_status: "past_due" })
          .eq("user_id", targetUserId);
        break;
      }
    }

    // Mark billing event as processed
    await supabase
      .from("billing_events")
      .update({ processed: true })
      .eq("subscription_id", subscriptionId)
      .eq("event_type", eventName);

    return new Response(JSON.stringify({ received: true, matched: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
