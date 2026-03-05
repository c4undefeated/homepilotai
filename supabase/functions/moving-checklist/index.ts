import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FALLBACK = { tasks: [], estimated_cost: 0 };

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { moveDate, currentAddress, newAddress } = await req.json();

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GEMINI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          {
            role: "system",
            content: `You are a moving assistant. Generate a comprehensive moving checklist.
Return ONLY valid JSON. No markdown. No prose. No code fences.
The JSON must match this exact shape:
{
  "tasks": [
    {
      "title": "Task name",
      "category": "before_move",
      "days_before_move": 30
    }
  ],
  "estimated_cost": 1500
}
category must be one of: before_move, moving_day, after_move, utilities, address_change.
days_before_move is how many days before the move date this should be done (0 = moving day).
Include 15-25 tasks covering all stages. Estimate a realistic total moving cost in USD.`,
          },
          {
            role: "user",
            content: `I'm moving${currentAddress ? ` from ${currentAddress}` : ""}${newAddress ? ` to ${newAddress}` : ""} on ${moveDate || "an upcoming date"}. Generate my moving checklist.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    let content: string = data.choices?.[0]?.message?.content ?? "";

    // Strip markdown code fences if the model wraps the JSON
    content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();

    let parsed: { tasks?: unknown; estimated_cost?: unknown };
    try {
      parsed = JSON.parse(content);
    } catch {
      console.error("moving-checklist: JSON parse failed, content:", content.slice(0, 300));
      return new Response(JSON.stringify(FALLBACK), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate shape before returning
    if (!Array.isArray(parsed.tasks) || typeof parsed.estimated_cost !== "number") {
      console.error("moving-checklist: unexpected shape", JSON.stringify(parsed).slice(0, 300));
      return new Response(JSON.stringify(FALLBACK), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("moving-checklist error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
