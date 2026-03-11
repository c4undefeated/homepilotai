import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

async function verifyStripeSignature(payload: string, sigHeader: string, secret: string): Promise<boolean> {
  const elements = sigHeader.split(",");
  let timestamp = "";
  let signatures: string[] = [];
  
  for (const element of elements) {
    const [key, value] = element.split("=");
    if (key === "t") timestamp = value;
    if (key === "v1") signatures.push(value);
  }

  if (!timestamp || signatures.length === 0) return false;

  const signedPayload = `${timestamp}.${payload}`;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(signedPayload));
  const computed = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  
  return signatures.includes(computed);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const rawBody = await req.text();

    // Verify Stripe webhook signature — reject all requests if secret is not configured
    const sigHeader = req.headers.get("stripe-signature");
    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET is not set — rejecting request");
      return new Response(JSON.stringify({ error: "Webhook secret not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!sigHeader) {
      console.error("Missing stripe-signature header");
      return new Response(JSON.stringify({ error: "Missing signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const valid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
    if (!valid) {
      console.error("Invalid Stripe webhook signature");
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const event = JSON.parse(rawBody);
    const eventType = event.type;
    const data = event.data?.object;

    console.log("Stripe webhook event:", eventType);

    const customerEmail = data?.customer_email || data?.customer_details?.email || data?.receipt_email;
    const customerId = String(data?.customer || "");
    const subscriptionId = String(data?.subscription || data?.id || "");

    // Insert billing event for audit
    await supabase.from("billing_events").insert({
      event_type: eventType,
      payload: event,
      user_id: null,
      subscription_id: subscriptionId || null,
      customer_id: customerId || null,
      processed: false,
    });

    // Find user by email — use getUserByEmail (O(1)) instead of listUsers (O(n))
    let targetUserId: string | null = null;
    if (customerEmail) {
      const { data: authData } = await supabase.auth.admin.getUserByEmail(customerEmail);
      if (authData?.user) {
        targetUserId = authData.user.id;
      }
    }

    if (!targetUserId) {
      console.warn("Could not match webhook to user. Email:", customerEmail);
      return new Response(JSON.stringify({ received: true, matched: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    switch (eventType) {
      case "checkout.session.completed":
      case "invoice.paid":
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const status = data?.status;
        const isActive = status === "active" || status === "trialing" || eventType === "checkout.session.completed" || eventType === "invoice.paid";
        
        const currentPeriodEnd = data?.current_period_end 
          ? new Date(data.current_period_end * 1000).toISOString() 
          : null;

        await supabase
          .from("profiles")
          .update({
            subscription_plan: isActive ? "pro" : "free",
            subscription_status: isActive ? "active" : status || "inactive",
            stripe_customer_id: customerId || undefined,
            stripe_subscription_id: subscriptionId || undefined,
            current_period_end: currentPeriodEnd,
            subscription_renewal_date: currentPeriodEnd ? currentPeriodEnd.split("T")[0] : null,
            pro_since: isActive ? new Date().toISOString() : null,
          })
          .eq("user_id", targetUserId);
        break;
      }
      case "customer.subscription.deleted": {
        await supabase
          .from("profiles")
          .update({
            subscription_plan: "free",
            subscription_status: "inactive",
          })
          .eq("user_id", targetUserId);
        break;
      }
    }

    // Mark billing event as processed
    await supabase
      .from("billing_events")
      .update({ processed: true })
      .eq("subscription_id", subscriptionId)
      .eq("event_type", eventType);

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
