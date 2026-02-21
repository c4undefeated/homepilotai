import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useSubscription } from "@/hooks/useSubscription";

export const useContactLimit = () => {
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const [weeklyCount, setWeeklyCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const FREE_WEEKLY_LIMIT = 1;

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    const load = async () => {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      const { count } = await supabase
        .from("inquiries")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", oneWeekAgo.toISOString());

      setWeeklyCount(count || 0);
      setLoading(false);
    };
    load();
  }, [user]);

  const canContact = isPro || weeklyCount < FREE_WEEKLY_LIMIT;
  const remaining = isPro ? Infinity : Math.max(0, FREE_WEEKLY_LIMIT - weeklyCount);

  return { canContact, remaining, weeklyCount, loading, isPro };
};
