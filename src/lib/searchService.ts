/**
 * searchService
 *
 * Central abstraction layer for all property-search operations.
 * Components should call searchService.search() instead of invoking
 * the edge function directly — this makes it trivial to swap the
 * backend implementation, add caching middleware, or inject test data.
 *
 * Architecture notes for future features:
 *   - Saved Searches: add saveSearch() / getSavedSearches() below
 *   - Search Alerts: add subscribe() / getAlerts()
 *   - AI Match Score: delegate to propertyService.getMatchScore()
 */

import { supabase } from "@/integrations/supabase/client";

// ── Shared types ─────────────────────────────────────────────────────────────

export interface Listing {
  place_id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  rating: number | null;
  total_ratings: number | null;
  phone: string | null;
  website: string | null;
  opening_hours: string[] | null;
  photos: string[];
  google_maps_url: string;
  estimated_rent: string | null;
  match_score: number | null;
}

export interface SearchFilters {
  city?: string | null;
  state?: string | null;
  beds?: number | null;
  baths?: number | null;
  budget?: number | null;
  lifestyle?: string[];
}

export interface SearchResult {
  listings: Listing[];
  filters: SearchFilters & { _originalQuery?: string };
  /** Total results returned by the backend (may be up to 40) */
  total_found?: number;
  /** Whether the backend has additional results beyond what was returned */
  has_more?: boolean;
  /** Recommended initial visible count (default 20) */
  visible_count?: number;
}

// Future: SavedSearch shape (for Saved Searches feature)
// export interface SavedSearch {
//   id: string;
//   user_id: string;
//   query: string;
//   filters: SearchFilters;
//   created_at: string;
// }

// Future: AI Match Score shape
// export interface MatchScore {
//   place_id: string;
//   score: number;         // 0–100
//   reasons: string[];
// }

// ── Search service ────────────────────────────────────────────────────────────

export const searchService = {
  /**
   * Run an AI-powered rental property search.
   * Delegates to the home-search edge function which handles:
   *   - NL query parsing (Gemini)
   *   - Geocoding (Google)
   *   - NearbySearch across multiple keywords/radii (Google)
   *   - DB-level Place Details caching (cached_places table)
   *   - AI ranking + rent estimation (Gemini)
   */
  async search(query: string, options?: { radius_miles?: number }): Promise<SearchResult> {
    const { data, error } = await supabase.functions.invoke("home-search", {
      body: { query, ...(options?.radius_miles ? { radius_miles: options.radius_miles } : {}) },
    });
    if (error) throw error;
    return data as SearchResult;
  },

  // Future stubs — implement when the features are built:
  //
  // async saveSearch(userId: string, query: string, filters: SearchFilters): Promise<void> {
  //   await supabase.from("saved_searches").insert({ user_id: userId, query, filters });
  // },
  //
  // async getSavedSearches(userId: string): Promise<SavedSearch[]> {
  //   const { data } = await supabase
  //     .from("saved_searches")
  //     .select("*")
  //     .eq("user_id", userId)
  //     .order("created_at", { ascending: false });
  //   return data || [];
  // },
};

// ── Property service (scoring, enrichment) ────────────────────────────────────

export const propertyService = {
  /**
   * Future: compute an AI match score for a single property against the
   * authenticated user's preferences.
   *
   * async getMatchScore(placeId: string, preferences: UserPreferences): Promise<MatchScore> {
   *   const { data, error } = await supabase.functions.invoke("property-match-score", {
   *     body: { place_id: placeId, preferences },
   *   });
   *   if (error) throw error;
   *   return data as MatchScore;
   * },
   */
};
