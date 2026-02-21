import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-custom-header, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const eventType = body?.event_type;

    // TODO: Verify Paddle webhook signature using PADDLE_WEBHOOK_SECRET
    // const webhookSecret = Deno.env.get("PADDLE_WEBHOOK_SECRET");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Placeholder: Map Paddle events to profile updates
    // Events to handle:
    // - subscription_created → set plan=pro, status=active
    // - subscription_updated → update status/renewal
    // - subscription_canceled → set status=canceled
    // - payment_succeeded → confirm active
    // - payment_failed → set status=past_due

    console.log("Paddle webhook received:", eventType);
    console.log("Body:", JSON.stringify(body));

    // Example handler structure (uncomment when Paddle is connected):
    /*
    const paddleCustomerId = body?.data?.customer_id;
    const paddleSubscriptionId = body?.data?.id;

    switch (eventType) {
      case "subscription.created":
      case "subscription.activated":
        await supabase
          .from("profiles")
          .update({
            subscription_plan: "pro",
            subscription_status: "active",
            paddle_customer_id: paddleCustomerId,
            paddle_subscription_id: paddleSubscriptionId,
            subscription_renewal_date: body?.data?.next_billed_at?.split("T")[0],
          })
          .eq("paddle_customer_id", paddleCustomerId);
        break;
      case "subscription.canceled":
        await supabase
          .from("profiles")
          .update({ subscription_status: "canceled" })
          .eq("paddle_subscription_id", paddleSubscriptionId);
        break;
      case "subscription.past_due":
        await supabase
          .from("profiles")
          .update({ subscription_status: "past_due" })
          .eq("paddle_subscription_id", paddleSubscriptionId);
        break;
    }
    */

    return new Response(JSON.stringify({ received: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
