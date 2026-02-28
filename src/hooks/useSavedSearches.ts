import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface SavedSearch {
  id: string;
  search_query: string;
  city: string | null;
  state: string | null;
  max_budget: number | null;
  bedrooms: number | null;
  pet_friendly: boolean;
  commute_address: string | null;
  created_at: string;
  last_alert_sent_at: string | null;
}

export type NewSavedSearch = Omit<SavedSearch, "id" | "created_at" | "last_alert_sent_at">;

export const useSavedSearches = () => {
  const { user } = useAuth();
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSearches = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("saved_searches")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setSavedSearches((data as SavedSearch[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchSearches(); }, [fetchSearches]);

  /** Returns current saved-search count — used for Free-tier limit check before saving. */
  const getCount = async (): Promise<number> => {
    if (!user) return 0;
    const { count } = await supabase
      .from("saved_searches")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);
    return count ?? 0;
  };

  const saveSearch = async (params: NewSavedSearch): Promise<{ error: string | null }> => {
    if (!user) return { error: "Not authenticated" };
    const { error } = await supabase
      .from("saved_searches")
      .insert({ ...params, user_id: user.id });
    if (!error) await fetchSearches();
    return { error: error?.message ?? null };
  };

  const deleteSearch = async (id: string): Promise<{ error: string | null }> => {
    if (!user) return { error: "Not authenticated" };
    const { error } = await supabase
      .from("saved_searches")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (!error) setSavedSearches(prev => prev.filter(s => s.id !== id));
    return { error: error?.message ?? null };
  };

  return { savedSearches, loading, saveSearch, deleteSearch, getCount, refetch: fetchSearches };
};
