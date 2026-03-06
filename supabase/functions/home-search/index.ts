import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ---------------------------------------------------------------------------
// In-memory isolate-level cache (guards against hot repeated calls in the
// same serverless instance; DB cache below guards across cold starts)
// ---------------------------------------------------------------------------
const isolateCache = new Map<string, { data: any[]; ts: number }>();
const ISOLATE_CACHE_TTL = 10 * 60 * 1000; // 10 min

// How long a cached_places row is considered fresh
const DB_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const SEARCH_KEYWORDS = [
  "apartments",
  "apartment complex",
  "rental apartments",
  "townhomes for rent",
  "leasing office",
];

// How many candidates to assemble from NearbySearch results
const CANDIDATE_POOL = 40;
// Only fetch Place Details (expensive) for this many; the rest use cache or basic data
const INITIAL_ENRICH_COUNT = 20;

// ---------------------------------------------------------------------------
// Compute search radii (metres) from a user-selected radius in miles.
// Three concentric rings at 25%, 60%, and 100% of max radius.
// ---------------------------------------------------------------------------
function computeSearchRadii(radiusMiles: number): number[] {
  const maxMetres = Math.round(radiusMiles * 1609.34);
  return [
    Math.round(maxMetres * 0.25),
    Math.round(maxMetres * 0.6),
    maxMetres,
  ];
}

// ---------------------------------------------------------------------------
// Blended candidate score for pre-ranking before Place Details enrichment.
// Factors: rating strength, review count (legitimacy), distance from centre.
// ---------------------------------------------------------------------------
function blendedCandidateScore(
  place: any,
  centerLat: number,
  centerLng: number,
  maxRadiusKm: number
): number {
  const rating = (place.rating || 0) / 5; // 0–1
  const reviews = Math.min((place.user_ratings_total || 0) / 200, 1); // 0–1, saturates at 200
  const pLat = place.geometry?.location?.lat ?? centerLat;
  const pLng = place.geometry?.location?.lng ?? centerLng;
  const distKm =
    Math.sqrt(
      Math.pow((pLat - centerLat) * 111, 2) +
        Math.pow(
          (pLng - centerLng) * 111 * Math.cos((centerLat * Math.PI) / 180),
          2
        )
    );
  const distScore = Math.max(0, 1 - distKm / maxRadiusKm); // closer = higher
  return rating * 0.45 + reviews * 0.3 + distScore * 0.25;
}

// ---------------------------------------------------------------------------
// AI: parse natural-language query → structured filters
// ---------------------------------------------------------------------------
async function parseFilters(query: string, apiKey: string) {
  const systemInstruction = `You extract search filters from rental home queries. Return ONLY a JSON object:
{
  "city": "city name",
  "state": "state abbreviation or full name",
  "keyword": "apartments",
  "beds": null or number,
  "baths": null or number,
  "budget": null or number,
  "lifestyle": [] (array of preferences like "pet friendly", "near downtown", etc.)
}
Do NOT invent data. If a field isn't mentioned, use null (or empty array for lifestyle). Always extract city and state. If state isn't explicitly mentioned, infer it from the city. Return ONLY valid JSON.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: query }] }],
      }),
    },
  );

  if (!response.ok) throw new Error("Failed to parse search query");

  const data = await response.json();
  let content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

  try {
    return JSON.parse(content);
  } catch {
    throw new Error("Could not understand search query. Try something like '2 bed in Raleigh NC'");
  }
}

// ---------------------------------------------------------------------------
// Google Places: geocode a location string → { lat, lng }
// ---------------------------------------------------------------------------
async function geocode(location: string, apiKey: string) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results?.length) throw new Error(`Could not find location: ${location}`);
  return data.results[0].geometry.location as { lat: number; lng: number };
}

// ---------------------------------------------------------------------------
// Google Places: NearbySearch (cheap tier — returns basic fields)
// ---------------------------------------------------------------------------
async function nearbySearch(
  keyword: string,
  lat: number,
  lng: number,
  radius: number,
  apiKey: string
): Promise<any[]> {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?keyword=${encodeURIComponent(keyword)}&location=${lat},${lng}&radius=${radius}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.results || [];
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// Google Places: Place Details (expensive — billed per call)
// Only called for places NOT found in the DB cache.
// ---------------------------------------------------------------------------
async function fetchPlaceDetails(placeId: string, apiKey: string): Promise<any | null> {
  try {
    const fields =
      "place_id,name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,opening_hours,photos,geometry";
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.result || null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Build a listing from a DB-cached row (no Google API call)
// ---------------------------------------------------------------------------
function buildListingFromCache(row: any, googleKey: string): any {
  const photoRefs: string[] = Array.isArray(row.photo_references) ? row.photo_references : [];
  const photos = photoRefs
    .slice(0, 5)
    .map(
      (ref: string) =>
        `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${ref}&key=${googleKey}`
    );

  return {
    place_id: row.place_id,
    title: row.name,
    address: row.formatted_address || row.vicinity || "",
    lat: parseFloat(row.lat),
    lng: parseFloat(row.lng),
    rating: row.rating ? parseFloat(row.rating) : null,
    total_ratings: row.user_ratings_total || null,
    phone: row.phone || null,
    website: row.website || null,
    opening_hours: row.opening_hours || null,
    photos,
    google_maps_url: `https://www.google.com/maps/place/?q=place_id:${row.place_id}`,
  };
}

// ---------------------------------------------------------------------------
// Build a listing from a fresh Place Details API response
// Returns _photoRefs separately so the caller can persist them (no API key)
// ---------------------------------------------------------------------------
function buildListingFromDetail(
  detail: any,
  place: any,
  googleKey: string
): { listing: any; photoRefs: string[] } {
  const d = detail || place;
  const photoRefs: string[] = [];
  const photos: string[] = [];

  for (const photo of (d.photos || []).slice(0, 5)) {
    photoRefs.push(photo.photo_reference);
    photos.push(
      `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${googleKey}`
    );
  }

  return {
    listing: {
      place_id: place.place_id,
      title: d.name || place.name,
      address: d.formatted_address || place.formatted_address || place.vicinity || "",
      lat: d.geometry?.location?.lat ?? place.geometry?.location?.lat,
      lng: d.geometry?.location?.lng ?? place.geometry?.location?.lng,
      rating: d.rating ?? place.rating ?? null,
      total_ratings: d.user_ratings_total ?? place.user_ratings_total ?? null,
      phone: d.formatted_phone_number || null,
      website: d.website || null,
      opening_hours: d.opening_hours?.weekday_text || null,
      photos,
      google_maps_url: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
    },
    photoRefs,
  };
}

// ---------------------------------------------------------------------------
// Build a lightweight listing directly from NearbySearch data (no Detail call)
// Used for positions 21–40 when not in DB cache — avoids expensive API calls.
// ---------------------------------------------------------------------------
function buildListingFromNearby(place: any, googleKey: string): any {
  const photos: string[] = (place.photos || [])
    .slice(0, 3)
    .map(
      (p: any) =>
        `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${p.photo_reference}&key=${googleKey}`
    );

  return {
    place_id: place.place_id,
    title: place.name,
    address: place.vicinity || place.formatted_address || "",
    lat: place.geometry?.location?.lat ?? null,
    lng: place.geometry?.location?.lng ?? null,
    rating: place.rating ?? null,
    total_ratings: place.user_ratings_total ?? null,
    phone: null,        // not available from NearbySearch
    website: null,      // not available from NearbySearch
    opening_hours: null, // not available from NearbySearch
    photos,
    google_maps_url: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
  };
}

// ---------------------------------------------------------------------------
// AI: filter + rank results and estimate monthly rent ranges
// ---------------------------------------------------------------------------
async function aiFilterAndEstimate(
  listings: any[],
  filters: any,
  apiKey: string
): Promise<any[]> {
  if (!listings.length) return [];

  const summaries = listings.map((l, i) => ({
    idx: i,
    name: l.title,
    address: l.address,
    rating: l.rating,
    total_ratings: l.total_ratings,
    has_website: !!l.website,
    has_photos: l.photos.length > 0,
  }));

  const prompt = `You are a rental property matching assistant. Given a user query and a list of properties, do two things:

1. RANK the properties by relevance to the user's needs. Consider:
   - Location match to the city/area
   - Property quality (rating, reviews)
   - Whether it's likely an actual apartment community (not a hotel or single listing)
   ${filters.budget ? `- User budget: $${filters.budget}/month` : ""}
   ${filters.beds ? `- User wants ${filters.beds} bedrooms` : ""}
   ${filters.lifestyle?.length ? `- User preferences: ${filters.lifestyle.join(", ")}` : ""}

2. For each property, ESTIMATE a monthly rent range based on:
   - The city's typical rent levels
   - Property rating and review count
   - Property name hints (luxury, affordable, etc.)
   - General market knowledge

Return ONLY a JSON array sorted by best match first:
[{"idx": 0, "score": 85, "est_rent_low": 900, "est_rent_high": 1300, "reason": "short reason"}, ...]

Include ALL properties. Return ONLY valid JSON array, no markdown.`;

  try {
    const userContent = `User query: "${filters._originalQuery || "apartments in " + filters.city}"\n\nProperties:\n${JSON.stringify(summaries)}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: prompt }] },
          contents: [{ role: "user", parts: [{ text: userContent }] }],
        }),
      },
    );

    if (!response.ok) {
      return listings.map((l) => ({ ...l, estimated_rent: null, match_score: null }));
    }

    const data = await response.json();
    let content = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

    const ranked = JSON.parse(content);
    const result: any[] = [];
    const includedIdxs = new Set<number>();

    for (const item of ranked) {
      const listing = listings[item.idx];
      if (!listing) continue;
      includedIdxs.add(item.idx);
      result.push({
        ...listing,
        estimated_rent:
          item.est_rent_low && item.est_rent_high
            ? `$${item.est_rent_low}–$${item.est_rent_high}/mo`
            : null,
        match_score: item.score || null,
      });
    }

    for (let i = 0; i < listings.length; i++) {
      if (!includedIdxs.has(i)) {
        result.push({ ...listings[i], estimated_rent: null, match_score: null });
      }
    }

    return result;
  } catch {
    return listings.map((l) => ({ ...l, estimated_rent: null, match_score: null }));
  }
}

// ---------------------------------------------------------------------------
// Main request handler
// ---------------------------------------------------------------------------
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query, radius_miles = 20 } = await req.json();

    const GOOGLE_KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!GOOGLE_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not configured");

    const AI_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!AI_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // ── 1. Parse query into structured filters ────────────────────────────────
    const filters = await parseFilters(query, AI_KEY);
    filters._originalQuery = query;

    if (!filters.city) {
      throw new Error("Please include a city in your search, e.g. 'apartments in Raleigh NC'");
    }

    const locationStr = `${filters.city}, ${filters.state || ""}`.trim();
    const isolateCacheKey = `v4|${locationStr.toLowerCase()}|r${radius_miles}`;

    // ── Isolate cache hit: skip Google calls entirely ─────────────────────────
    const isolateCached = isolateCache.get(isolateCacheKey);
    if (isolateCached && Date.now() - isolateCached.ts < ISOLATE_CACHE_TTL) {
      const filtered = await aiFilterAndEstimate(isolateCached.data, filters, AI_KEY);
      const total_found = filtered.length;
      return new Response(
        JSON.stringify({
          listings: filtered,
          filters,
          total_found,
          has_more: false,
          visible_count: Math.min(20, total_found),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── 2. Geocode ─────────────────────────────────────────────────────────────
    const { lat, lng } = await geocode(locationStr, GOOGLE_KEY);

    // ── 3. NearbySearch: 5 keywords × 3 radii = 15 cheap API calls ───────────
    // Radii respect the user-selected radius (not hardcoded to 15km any more)
    const searchRadii = computeSearchRadii(radius_miles);
    const maxRadiusKm = (radius_miles * 1609.34) / 1000;

    const searchTasks = SEARCH_KEYWORDS.flatMap((kw) =>
      searchRadii.map((r) => nearbySearch(kw, lat, lng, r, GOOGLE_KEY))
    );
    const allBatches = await Promise.all(searchTasks);

    const nearbyMap = new Map<string, any>();
    for (const batch of allBatches) {
      for (const p of batch) {
        if (p.place_id && (p.formatted_address || p.vicinity)) {
          nearbyMap.set(p.place_id, p);
        }
      }
    }

    // Blended sort: rating strength + review legitimacy + proximity
    // Pick top CANDIDATE_POOL (40) to assemble the full result set
    const topEntries = Array.from(nearbyMap.entries())
      .sort(
        (a, b) =>
          blendedCandidateScore(b[1], lat, lng, maxRadiusKm) -
          blendedCandidateScore(a[1], lat, lng, maxRadiusKm)
      )
      .slice(0, CANDIDATE_POOL);

    const topPlaceIds = topEntries.map(([id]) => id);

    // ── 4. Check DB cache: which places have fresh details already? ───────────
    const freshCutoff = new Date(Date.now() - DB_CACHE_TTL_MS).toISOString();
    const { data: cachedRows } = await supabase
      .from("cached_places")
      .select("*")
      .in("place_id", topPlaceIds)
      .gte("last_fetched", freshCutoff);

    const dbCacheMap = new Map<string, any>(
      (cachedRows || []).map((r: any) => [r.place_id, r])
    );

    // Split candidates: first 20 get full enrichment, rest use cache-or-basic
    const enrichEntries = topEntries.slice(0, INITIAL_ENRICH_COUNT);
    const basicEntries = topEntries.slice(INITIAL_ENRICH_COUNT);

    const uncachedEnrich = enrichEntries.filter(([id]) => !dbCacheMap.has(id));

    console.log(
      `DB cache: ${dbCacheMap.size}/${topPlaceIds.length} places fresh. ` +
        `Fetching Place Details for ${uncachedEnrich.length} uncached (of first ${INITIAL_ENRICH_COUNT}).`
    );

    // ── 5. Fetch Place Details ONLY for uncached places in first 20 ───────────
    const freshResults = await Promise.all(
      uncachedEnrich.map(async ([placeId, place]) => {
        const detail = await fetchPlaceDetails(placeId, GOOGLE_KEY);
        return { placeId, place, detail };
      })
    );

    // ── 6. Upsert newly fetched details into DB cache ─────────────────────────
    if (freshResults.length > 0) {
      const rows = freshResults.map(({ placeId, place, detail }) => {
        const d = detail || place;
        const photoRefs = (d.photos || [])
          .slice(0, 5)
          .map((p: any) => p.photo_reference);

        return {
          place_id: placeId,
          name: d.name || place.name || "",
          formatted_address:
            d.formatted_address || place.formatted_address || place.vicinity || "",
          vicinity: place.vicinity || null,
          lat: d.geometry?.location?.lat ?? place.geometry?.location?.lat,
          lng: d.geometry?.location?.lng ?? place.geometry?.location?.lng,
          rating: d.rating ?? place.rating ?? null,
          user_ratings_total: d.user_ratings_total ?? place.user_ratings_total ?? null,
          phone: d.formatted_phone_number || null,
          website: d.website || null,
          opening_hours: d.opening_hours?.weekday_text || null,
          photo_references: photoRefs,
          last_fetched: new Date().toISOString(),
        };
      });

      await supabase.from("cached_places").upsert(rows, { onConflict: "place_id" });
    }

    // ── 7. Assemble listings ──────────────────────────────────────────────────
    // First 20: DB cache → fresh Place Details (fully enriched)
    // Next 20: DB cache → NearbySearch basic data (cost-free fallback)
    const listings: any[] = [];

    for (const [placeId, place] of enrichEntries) {
      if (dbCacheMap.has(placeId)) {
        listings.push(buildListingFromCache(dbCacheMap.get(placeId), GOOGLE_KEY));
      } else {
        const fresh = freshResults.find((r) => r.placeId === placeId);
        if (fresh) {
          const { listing } = buildListingFromDetail(fresh.detail, fresh.place, GOOGLE_KEY);
          listings.push(listing);
        }
      }
    }

    for (const [placeId, place] of basicEntries) {
      if (dbCacheMap.has(placeId)) {
        // Already fully cached — serve rich data for free
        listings.push(buildListingFromCache(dbCacheMap.get(placeId), GOOGLE_KEY));
      } else {
        // Not cached — use basic NearbySearch data (no Place Details call)
        listings.push(buildListingFromNearby(place, GOOGLE_KEY));
      }
    }

    // ── 8. Warm isolate cache with raw listings ───────────────────────────────
    isolateCache.set(isolateCacheKey, { data: listings, ts: Date.now() });

    // ── 9. AI rank + rent estimate (across all candidates) ───────────────────
    const ranked = await aiFilterAndEstimate(listings, filters, AI_KEY);
    const total_found = ranked.length;

    return new Response(
      JSON.stringify({
        listings: ranked,
        filters,
        total_found,
        has_more: false, // we return everything we found; frontend paginates
        visible_count: Math.min(20, total_found),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("home-search error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
