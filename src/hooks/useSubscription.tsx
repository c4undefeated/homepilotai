import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface SubscriptionData {
  plan: "free" | "pro";
  status: string;
  renewalDate: string | null;
  loading: boolean;
  isPro: boolean;
}

export const useSubscription = (): SubscriptionData => {
  const { user } = useAuth();
  const [plan, setPlan] = useState<"free" | "pro">("free");
  const [status, setStatus] = useState("inactive");
  const [renewalDate, setRenewalDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    supabase
      .from("profiles")
      .select("subscription_plan, subscription_status, subscription_renewal_date")
      .eq("user_id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setPlan((data.subscription_plan as "free" | "pro") || "free");
          setStatus(data.subscription_status || "inactive");
          setRenewalDate(data.subscription_renewal_date);
        }
        setLoading(false);
      });
  }, [user]);

  return { plan, status, renewalDate, loading, isPro: plan === "pro" && status === "active" };
};
