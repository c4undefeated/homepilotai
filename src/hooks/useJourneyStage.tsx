import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export type JourneyStage = "browsing" | "contacting" | "applying" | "approved";

export const useJourneyStage = () => {
  const { user } = useAuth();
  const [stage, setStage] = useState<JourneyStage>("browsing");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    const load = async () => {
      const { data } = await supabase
        .from("applications")
        .select("status")
        .eq("user_id", user.id);

      const statuses = (data || []).map(a => a.status);

      if (statuses.includes("approved") || statuses.includes("signed_lease")) {
        setStage("approved");
      } else if (statuses.includes("applied")) {
        setStage("applying");
      } else if (statuses.includes("contacted") || statuses.includes("tour_requested") || statuses.includes("tour_scheduled")) {
        setStage("contacting");
      } else {
        setStage("browsing");
      }
      setLoading(false);
    };
    load();
  }, [user]);

  return { stage, loading };
};
