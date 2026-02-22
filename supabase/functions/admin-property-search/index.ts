import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Rate limiting: track searches per admin per day
const searchCounts = new Map<string, { count: number; date: string }>();
const DAILY_LIMIT = 30;

// Cache: 10 min TTL
const cache = new Map<string, { data: any; ts: number }>();
const CACHE_TTL = 10 * 60 * 1000;

function checkRateLimit(userId: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  const entry = searchCounts.get(userId);
  if (!entry || entry.date !== today) {
    searchCounts.set(userId, { count: 1, date: today });
    return true;
  }
  if (entry.count >= DAILY_LIMIT) return false;
  entry.count++;
  return true;
}

async function geocode(location: string, apiKey: string) {
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(location)}&key=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();
  if (!data.results?.length) throw new Error(`Could not find location: ${location}`);
  return data.results[0].geometry.location;
}

async function searchPlaces(lat: number, lng: number, radius: number, googleKey: string): Promise<any[]> {
  const keywords = ["apartments", "apartment complex", "rental apartments", "leasing office"];
  const tasks = keywords.map(async (keyword) => {
    try {
      const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?keyword=${encodeURIComponent(keyword)}&location=${lat},${lng}&radius=${radius}&key=${googleKey}`;
      const res = await fetch(url);
      const data = await res.json();
      return data.results || [];
    } catch {
      return [];
    }
  });
  const results = await Promise.all(tasks);
  return results.flat();
}

async function fetchPlaceDetails(placeId: string, googleKey: string): Promise<any> {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=place_id,name,formatted_address,formatted_phone_number,website,rating,user_ratings_total,photos,geometry&key=${googleKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.result || null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user: caller } } = await callerClient.auth.getUser();
    if (!caller) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: callerRoles } = await supabaseAdmin
      .from("user_roles").select("role").eq("user_id", caller.id);
    const isAdmin = callerRoles?.some((r: any) => r.role === "admin");
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Rate limit
    if (!checkRateLimit(caller.id)) {
      return new Response(JSON.stringify({ error: "Daily search limit reached (30/day). Try again tomorrow." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { location, radius_miles } = await req.json();
    if (!location) throw new Error("Location is required");

    const GOOGLE_API_KEY = Deno.env.get("GOOGLE_PLACES_API_KEY");
    if (!GOOGLE_API_KEY) throw new Error("GOOGLE_PLACES_API_KEY is not configured");

    const radiusMeters = (radius_miles || 10) * 1609;
    const cacheKey = `admin|${location}|${radius_miles}`.toLowerCase();

    // Check cache
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return new Response(JSON.stringify({ listings: cached.data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Geocode
    const { lat, lng } = await geocode(location, GOOGLE_API_KEY);

    // Search
    const allResults = await searchPlaces(lat, lng, radiusMeters, GOOGLE_API_KEY);
    
    // Deduplicate by place_id
    const uniquePlaces = new Map<string, any>();
    for (const p of allResults) {
      if (p.place_id) uniquePlaces.set(p.place_id, p);
    }

    // Get top 20 by rating
    const top = Array.from(uniquePlaces.values())
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 20);

    // Fetch details concurrently
    const listings = await Promise.all(
      top.map(async (place) => {
        const detail = await fetchPlaceDetails(place.place_id, GOOGLE_API_KEY);
        const d = detail || place;
        const photos: string[] = [];
        if (d.photos?.length) {
          for (const photo of d.photos.slice(0, 3)) {
            photos.push(
              `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${photo.photo_reference}&key=${GOOGLE_API_KEY}`
            );
          }
        }
        return {
          place_id: place.place_id,
          title: d.name || place.name,
          address: d.formatted_address || place.formatted_address || place.vicinity || "",
          rating: d.rating || place.rating || null,
          total_ratings: d.user_ratings_total || place.user_ratings_total || null,
          phone: d.formatted_phone_number || null,
          website: d.website || null,
          photos,
          lat: d.geometry?.location?.lat || place.geometry?.location?.lat,
          lng: d.geometry?.location?.lng || place.geometry?.location?.lng,
        };
      })
    );

    // Look up enrichment status for all place_ids
    const placeIds = listings.map(l => l.place_id);
    const { data: enrichedData } = await supabaseAdmin
      .from("properties_enriched")
      .select("place_id, leasing_email, verified_email, contact_notes")
      .in("place_id", placeIds);

    const { data: floorplanData } = await supabaseAdmin
      .from("property_floorplans")
      .select("place_id")
      .in("place_id", placeIds)
      .eq("is_active", true);

    const enrichedMap = new Map((enrichedData || []).map((e: any) => [e.place_id, e]));
    const floorplanSet = new Set((floorplanData || []).map((f: any) => f.place_id));

    const enrichedListings = listings.map(l => ({
      ...l,
      has_enrichment: enrichedMap.has(l.place_id),
      has_verified_email: enrichedMap.get(l.place_id)?.verified_email || false,
      has_email: !!enrichedMap.get(l.place_id)?.leasing_email,
      has_notes: !!enrichedMap.get(l.place_id)?.contact_notes,
      has_floorplans: floorplanSet.has(l.place_id),
    }));

    cache.set(cacheKey, { data: enrichedListings, ts: Date.now() });

    return new Response(JSON.stringify({ listings: enrichedListings }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("admin-property-search error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
