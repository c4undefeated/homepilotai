import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { place_id, lat, lng, address } = await req.json();
    if (!place_id || lat == null || lng == null) {
      return new Response(JSON.stringify({ error: "place_id, lat, lng required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Check if we already have a cached, non-stale score
    const { data: existing } = await supabase
      .from("properties_enriched")
      .select("safety_score, safety_label, safety_last_updated, safety_override, safety_override_value")
      .eq("place_id", place_id)
      .maybeSingle();

    if (existing) {
      // If override, return override value
      if (existing.safety_override && existing.safety_override_value != null) {
        const label = getLabel(existing.safety_override_value);
        return new Response(
          JSON.stringify({ safety_score: existing.safety_override_value, safety_label: label, cached: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // If score exists and is less than 30 days old, return cached
      if (existing.safety_score != null && existing.safety_last_updated) {
        const age = Date.now() - new Date(existing.safety_last_updated).getTime();
        const thirtyDays = 30 * 24 * 60 * 60 * 1000;
        if (age < thirtyDays) {
          return new Response(
            JSON.stringify({
              safety_score: existing.safety_score,
              safety_label: existing.safety_label,
              cached: true,
            }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
      }
    }

    // Calculate via AI
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      return new Response(JSON.stringify({ error: "AI key not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const prompt = `You are a neighborhood safety analyst. Given the location coordinates (${lat}, ${lng}) and address "${address || "unknown"}", estimate a neighborhood safety score from 0 to 10 (one decimal place).

Consider these weighted factors:
- Violent crime rate (35%): Based on known crime patterns for this area
- Property crime rate (25%): Based on known property crime trends
- Population density (10%): Higher density can mean more incidents but also more eyes
- Walkability (10%): Walkable areas tend to be safer
- Lighting/livability (10%): Well-maintained areas with good infrastructure
- Residential/family density (10%): Family-oriented areas tend to be safer

Return ONLY a JSON object with these exact fields:
{
  "score": <number 0-10, one decimal>,
  "label": "<Very Safe|Average|Higher Crime Area>",
  "reasoning": "<one short sentence explaining the score>"
}

Rules:
- Score >= 8 = "Very Safe"
- Score >= 5 and < 8 = "Average"
- Score < 5 = "Higher Crime Area"
- Be realistic and balanced. Most suburban apartments score 6-8. Urban areas vary 4-8. Rural areas 7-9.`;

    const aiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 },
        }),
      },
    );

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      console.error("AI error:", errText);
      return new Response(JSON.stringify({ error: "AI scoring failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const content = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "";

    // Parse JSON from AI response
    let score = 6.5;
    let label = "Average";
    let reasoning = "";

    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        score = Math.round(Math.min(10, Math.max(0, parseFloat(parsed.score))) * 10) / 10;
        label = getLabel(score);
        reasoning = parsed.reasoning || "";
      }
    } catch {
      console.error("Failed to parse AI response:", content);
    }

    // Upsert to DB
    if (existing) {
      await supabase
        .from("properties_enriched")
        .update({
          safety_score: score,
          safety_label: label,
          safety_last_updated: new Date().toISOString(),
        })
        .eq("place_id", place_id);
    } else {
      await supabase
        .from("properties_enriched")
        .insert({
          place_id,
          safety_score: score,
          safety_label: label,
          safety_last_updated: new Date().toISOString(),
        });
    }

    return new Response(
      JSON.stringify({ safety_score: score, safety_label: label, reasoning, cached: false }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Safety score error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function getLabel(score: number): string {
  if (score >= 8) return "Very Safe";
  if (score >= 5) return "Average";
  return "Higher Crime Area";
}
