import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface SafetyScoreResult {
  safety_score: number | null;
  safety_label: string | null;
  loading: boolean;
}

// Simple in-memory cache to avoid duplicate requests per session
const scoreCache = new Map<string, { score: number; label: string }>();

export const useSafetyScore = (
  placeId: string | undefined,
  lat: number | undefined,
  lng: number | undefined,
  address?: string
): SafetyScoreResult => {
  const [score, setScore] = useState<number | null>(null);
  const [label, setLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!placeId || lat == null || lng == null) return;

    // Check memory cache
    const cached = scoreCache.get(placeId);
    if (cached) {
      setScore(cached.score);
      setLabel(cached.label);
      return;
    }

    let cancelled = false;
    const fetchScore = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("safety-score", {
          body: { place_id: placeId, lat, lng, address },
        });
        if (cancelled) return;
        if (error) throw error;
        if (data?.safety_score != null) {
          setScore(data.safety_score);
          setLabel(data.safety_label);
          scoreCache.set(placeId, { score: data.safety_score, label: data.safety_label });
        }
      } catch (e) {
        console.error("Safety score fetch failed:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchScore();
    return () => { cancelled = true; };
  }, [placeId, lat, lng, address]);

  return { safety_score: score, safety_label: label, loading };
};
