import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Simple in-memory cache (per isolate)
const cache = new Map<string, { data: any; ts: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query } = await req.json();
    const GOOGLE_API_KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!GOOGLE_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not configured");

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Step 1: Use AI to parse filters from user query
    const parseResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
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
  "keyword": "apartments" (or more specific like "pet friendly apartments" if mentioned),
  "beds": null or number,
  "baths": null or number,
  "budget": null or number
}
Do NOT invent data. If a field isn't mentioned, use null. Always extract city and state. If state isn't explicitly mentioned, infer it from the city. Return ONLY valid JSON.`
          },
          { role: "user", content: query }
        ],
      }),
    });

    if (!parseResponse.ok) {
      const t = await parseResponse.text();
      console.error("AI parse error:", parseResponse.status, t);
      throw new Error("Failed to parse search query");
    }

    const parseData = await parseResponse.json();
    let content = parseData.choices?.[0]?.message?.content || "";
    // Strip markdown code fences if present
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    
    let filters: { city: string; state: string; keyword: string; beds: number | null; baths: number | null; budget: number | null };
    try {
      filters = JSON.parse(content);
    } catch {
      console.error("Failed to parse AI response:", content);
      throw new Error("Could not understand search query. Try something like '2 bed in Raleigh NC'");
    }

    if (!filters.city) {
      throw new Error("Please include a city in your search, e.g. 'apartments in Raleigh NC'");
    }

    const locationStr = `${filters.city}, ${filters.state || ""}`.trim();
    const cacheKey = `${locationStr}|${filters.keyword || "apartments"}`.toLowerCase();

    // Check cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return new Response(JSON.stringify({ listings: cached.data, filters }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Step 2: Geocode city
    const geoUrl = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(locationStr)}&key=${GOOGLE_API_KEY}`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();
    
    if (!geoData.results?.length) {
      throw new Error(`Could not find location: ${locationStr}`);
    }

    const { lat, lng } = geoData.results[0].geometry.location;

    // Step 3: Search for apartments with Places API (Text Search)
    const keyword = filters.keyword || "apartments";
    let allPlaces: any[] = [];
    let radiusMiles = 10;
    
    // First pass
    const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(keyword + " for rent")}&location=${lat},${lng}&radius=${radiusMiles * 1609}&type=lodging&key=${GOOGLE_API_KEY}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();
    allPlaces = searchData.results || [];

    // Expand radius if < 15 results
    if (allPlaces.length < 15 && radiusMiles === 10) {
      radiusMiles = 20;
      const expandUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${encodeURIComponent(keyword + " for rent")}&location=${lat},${lng}&radius=${radiusMiles * 1609}&type=lodging&key=${GOOGLE_API_KEY}`;
      const expandRes = await fetch(expandUrl);
      const expandData = await expandRes.json();
      // Merge, deduplicate by place_id
      const existingIds = new Set(allPlaces.map((p: any) => p.place_id));
      for (const p of (expandData.results || [])) {
        if (!existingIds.has(p.place_id)) allPlaces.push(p);
      }
    }

    // Get next page if available and we have < 20
    if (allPlaces.length < 20 && searchData.next_page_token) {
      await new Promise(r => setTimeout(r, 2000)); // Google requires delay
      const nextUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?pagetoken=${searchData.next_page_token}&key=${GOOGLE_API_KEY}`;
      const nextRes = await fetch(nextUrl);
      const nextData = await nextRes.json();
      const existingIds = new Set(allPlaces.map((p: any) => p.place_id));
      for (const p of (nextData.results || [])) {
        if (!existingIds.has(p.place_id)) allPlaces.push(p);
      }
    }

    // Filter out results without formatted_address
    allPlaces = allPlaces.filter((p: any) => p.formatted_address);

    // Take up to 24 results
    const places = allPlaces.slice(0, 24);

    // Step 4: Fetch Place Details for each (batch in parallel, max 10 at a time)
    const detailsBatches: any[][] = [];
    for (let i = 0; i < places.length; i += 10) {
      detailsBatches.push(places.slice(i, i + 10));
    }

    const listings: any[] = [];
    for (const batch of detailsBatches) {
      const detailPromises = batch.map(async (place: any) => {
        try {
          const detailUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=place_id,name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,opening_hours,photos,geometry&key=${GOOGLE_API_KEY}`;
          const detailRes = await fetch(detailUrl);
          const detailData = await detailRes.json();
          const d = detailData.result || place;

          // Build photo URLs (up to 5)
          const photos: string[] = [];
          if (d.photos?.length) {
            for (const photo of d.photos.slice(0, 5)) {
              photos.push(
                `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${GOOGLE_API_KEY}`
              );
            }
          }

          return {
            place_id: place.place_id,
            title: d.name || place.name,
            address: d.formatted_address || place.formatted_address,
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
        } catch (err) {
          console.error("Detail fetch error for", place.place_id, err);
          return {
            place_id: place.place_id,
            title: place.name,
            address: place.formatted_address,
            lat: place.geometry?.location?.lat,
            lng: place.geometry?.location?.lng,
            rating: place.rating || null,
            total_ratings: place.user_ratings_total || null,
            phone: null,
            website: null,
            opening_hours: null,
            photos: [],
            google_maps_url: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
          };
        }
      });
      const results = await Promise.all(detailPromises);
      listings.push(...results);
    }

    // Cache results
    cache.set(cacheKey, { data: listings, ts: Date.now() });

    return new Response(JSON.stringify({ listings, filters }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("home-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
