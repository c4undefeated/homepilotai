import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// In-memory cache per isolate
const cache = new Map<string, { data: any; ts: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const SEARCH_KEYWORDS = [
  "apartments",
  "apartment complex",
  "apartment building",
  "rental apartments",
  "luxury apartments",
  "affordable housing",
  "townhomes for rent",
  "rental community",
  "leasing office",
];

const SEARCH_RADII = [2000, 5000, 10000, 15000]; // meters

async function parseFilters(query: string, apiKey: string) {
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "system",
          content: `You extract search filters from rental home queries. Return ONLY a JSON object:
{
  "city": "city name",
  "state": "state abbreviation or full name",
  "keyword": "apartments",
  "beds": null or number,
  "baths": null or number,
  "budget": null or number,
  "lifestyle": [] (array of preferences like "pet friendly", "near downtown", etc.)
}
Do NOT invent data. If a field isn't mentioned, use null (or empty array for lifestyle). Always extract city and state. If state isn't explicitly mentioned, infer it from the city. Return ONLY valid JSON.`,
        },
        { role: "user", content: query },
      ],
    }),
  });

  if (!response.ok) {
    const t = await response.text();
    console.error("AI parse error:", response.status, t);
    throw new Error("Failed to parse search query");
  }

  const data = await response.json();
  let content = data.choices?.[0]?.message?.content || "";
  content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

  try {
    return JSON.parse(content);
  } catch {
    console.error("Failed to parse AI response:", content);
    throw new Error("Could not understand search query. Try something like '2 bed in Raleigh NC'");
  }
}

async function geocode(location: string, apiKey: string) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results?.length) throw new Error(`Could not find location: ${location}`);
  return data.results[0].geometry.location; // { lat, lng }
}

async function fetchWithPagination(baseUrl: string, apiKey: string, maxPages: number = 3): Promise<any[]> {
  const results: any[] = [];
  let url = baseUrl;
  let page = 0;

  while (page < maxPages) {
    const res = await fetch(url);
    const data = await res.json();
    if (data.results?.length) results.push(...data.results);

    if (!data.next_page_token || page >= maxPages - 1) break;

    // Google requires ~2s delay before using next_page_token
    await new Promise((r) => setTimeout(r, 2000));
    url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?pagetoken=${data.next_page_token}&key=${apiKey}`;
    page++;
  }

  return results;
}

async function searchAllKeywordsAndRadii(lat: number, lng: number, googleKey: string): Promise<Map<string, any>> {
  const allPlaces = new Map<string, any>(); // place_id -> place

  // Build all search tasks
  const tasks: Array<{ keyword: string; radius: number }> = [];
  for (const keyword of SEARCH_KEYWORDS) {
    for (const radius of SEARCH_RADII) {
      tasks.push({ keyword, radius });
    }
  }

  // Run in batches of 6 to avoid overwhelming the API
  const BATCH_SIZE = 6;
  for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
    const batch = tasks.slice(i, i + BATCH_SIZE);
    const batchPromises = batch.map(async ({ keyword, radius }) => {
      try {
        const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?keyword=${encodeURIComponent(keyword)}&location=${lat},${lng}&radius=${radius}&key=${googleKey}`;
        return await fetchWithPagination(url, googleKey, 3);
      } catch (err) {
        console.error(`Search error for "${keyword}" r=${radius}:`, err);
        return [];
      }
    });

    const batchResults = await Promise.all(batchPromises);
    for (const places of batchResults) {
      for (const p of places) {
        if (p.place_id && (p.formatted_address || p.vicinity)) {
          allPlaces.set(p.place_id, p);
        }
      }
    }
  }

  return allPlaces;
}

async function fetchPlaceDetails(placeId: string, googleKey: string): Promise<any> {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,opening_hours,photos,geometry&key=${googleKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.result || null;
  } catch (err) {
    console.error("Detail fetch error for", placeId, err);
    return null;
  }
}

function buildListing(detail: any, place: any, googleKey: string) {
  const d = detail || place;
  const photos: string[] = [];
  if (d.photos?.length) {
    for (const photo of d.photos.slice(0, 5)) {
      photos.push(
        `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${googleKey}`
      );
    }
  }

  return {
    place_id: place.place_id,
    title: d.name || place.name,
    address: d.formatted_address || place.formatted_address || place.vicinity || "",
    lat: d.geometry?.location?.lat || place.geometry?.location?.lat,
    lng: d.geometry?.location?.lng || place.geometry?.location?.lng,
    rating: d.rating || place.rating || null,
    total_ratings: d.user_ratings_total || place.user_ratings_total || null,
    phone: d.formatted_phone_number || null,
    website: d.website || null,
    opening_hours: d.opening_hours?.weekday_text || null,
    photos,
    google_maps_url: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
  };
}

async function aiFilterAndEstimate(
  listings: any[],
  filters: any,
  apiKey: string
): Promise<any[]> {
  if (!listings.length) return [];

  // Build a compact summary for the AI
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
   - Property rating and review count (higher rated = potentially higher rent)
   - Property name hints (luxury, affordable, etc.)
   - General market knowledge

Return ONLY a JSON array of objects, sorted by best match first:
[{"idx": 0, "score": 85, "est_rent_low": 900, "est_rent_high": 1300, "reason": "short reason"}, ...]

Include ALL properties. Return ONLY valid JSON array, no markdown.`;

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: prompt },
          {
            role: "user",
            content: `User query: "${filters._originalQuery || "apartments in " + filters.city}"

Properties (${summaries.length} total):
${JSON.stringify(summaries)}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI filter error:", response.status);
      // Fallback: return listings as-is with no rent estimate
      return listings.map((l) => ({ ...l, estimated_rent: null, match_score: null }));
    }

    const data = await response.json();
    let content = data.choices?.[0]?.message?.content || "";
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();

    const ranked = JSON.parse(content);
    const result: any[] = [];

    for (const item of ranked) {
      const listing = listings[item.idx];
      if (!listing) continue;
      result.push({
        ...listing,
        estimated_rent: item.est_rent_low && item.est_rent_high
          ? `$${item.est_rent_low}–$${item.est_rent_high}/mo`
          : null,
        match_score: item.score || null,
      });
    }

    // Add any listings the AI missed
    const includedIdxs = new Set(ranked.map((r: any) => r.idx));
    for (let i = 0; i < listings.length; i++) {
      if (!includedIdxs.has(i)) {
        result.push({ ...listings[i], estimated_rent: null, match_score: null });
      }
    }

    return result;
  } catch (err) {
    console.error("AI filter/estimate error:", err);
    return listings.map((l) => ({ ...l, estimated_rent: null, match_score: null }));
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query } = await req.json();
    const GOOGLE_API_KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!GOOGLE_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not configured");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Step 1: Parse filters
    const filters = await parseFilters(query, LOVABLE_API_KEY);
    filters._originalQuery = query;

    if (!filters.city) {
      throw new Error("Please include a city in your search, e.g. 'apartments in Raleigh NC'");
    }

    const locationStr = `${filters.city}, ${filters.state || ""}`.trim();
    const cacheKey = `v2|${locationStr}`.toLowerCase();

    // Check cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      // Re-run AI filtering on cached places (filters may differ)
      const filtered = await aiFilterAndEstimate(cached.data, filters, LOVABLE_API_KEY);
      return new Response(JSON.stringify({ listings: filtered.slice(0, 50), filters }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 2: Geocode
    const { lat, lng } = await geocode(locationStr, GOOGLE_API_KEY);

    // Step 3-6: Multi-keyword, multi-radius search with pagination and dedup
    console.log(`Searching ${SEARCH_KEYWORDS.length} keywords × ${SEARCH_RADII.length} radii for ${locationStr}`);
    const allPlaces = await searchAllKeywordsAndRadii(lat, lng, GOOGLE_API_KEY);
    console.log(`Found ${allPlaces.size} unique places`);

    // Step 7: Fetch details (batch in parallel, max 10 at a time)
    const placeEntries = Array.from(allPlaces.entries());
    const listings: any[] = [];
    const DETAIL_BATCH = 10;

    for (let i = 0; i < placeEntries.length; i += DETAIL_BATCH) {
      const batch = placeEntries.slice(i, i + DETAIL_BATCH);
      const detailResults = await Promise.all(
        batch.map(async ([placeId, place]) => {
          const detail = await fetchPlaceDetails(placeId, GOOGLE_API_KEY);
          return buildListing(detail, place, GOOGLE_API_KEY);
        })
      );
      listings.push(...detailResults);
    }

    // Cache raw listings (before AI filtering)
    cache.set(cacheKey, { data: listings, ts: Date.now() });

    // Step 8-9: AI filtering and rent estimation
    const filtered = await aiFilterAndEstimate(listings, filters, LOVABLE_API_KEY);

    // Step 10: Return top 20-50
    return new Response(JSON.stringify({ listings: filtered.slice(0, 50), filters }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("home-search error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
