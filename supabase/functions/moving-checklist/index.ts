import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Non-empty fallback so the UI always has something to show
const FALLBACK = {
  estimated_cost: 1200,
  tasks: [
    { title: "Notify landlord / give notice", category: "before_move", days_before_move: 30 },
    { title: "Research and book a moving company", category: "before_move", days_before_move: 28 },
    { title: "Start collecting packing supplies", category: "before_move", days_before_move: 21 },
    { title: "Declutter and donate unwanted items", category: "before_move", days_before_move: 21 },
    { title: "Begin packing non-essentials", category: "before_move", days_before_move: 14 },
    { title: "Transfer or cancel utilities at old address", category: "utilities", days_before_move: 14 },
    { title: "Set up utilities at new address", category: "utilities", days_before_move: 10 },
    { title: "Update address with USPS (mail forwarding)", category: "address_change", days_before_move: 7 },
    { title: "Notify bank and credit cards of new address", category: "address_change", days_before_move: 7 },
    { title: "Pack remaining rooms", category: "before_move", days_before_move: 3 },
    { title: "Confirm moving company details", category: "before_move", days_before_move: 2 },
    { title: "Defrost freezer and prep appliances", category: "before_move", days_before_move: 1 },
    { title: "Load truck / oversee movers", category: "moving_day", days_before_move: 0 },
    { title: "Do final walkthrough of old home", category: "moving_day", days_before_move: 0 },
    { title: "Hand over keys to old address", category: "moving_day", days_before_move: 0 },
    { title: "Unpack essentials box first", category: "after_move", days_before_move: -1 },
    { title: "Update driver's license / ID", category: "address_change", days_before_move: -3 },
    { title: "Register with new doctor / dentist", category: "after_move", days_before_move: -7 },
  ],
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { moveDate, currentAddress, newAddress } = await req.json();

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const systemPrompt =
      `You are a moving assistant. Return ONLY valid JSON with no markdown, no prose, no code fences.` +
      `\nThe JSON must match this exact shape:` +
      `\n{` +
      `\n  "tasks": [` +
      `\n    { "title": "Task name", "category": "before_move", "days_before_move": 30 }` +
      `\n  ],` +
      `\n  "estimated_cost": 1500` +
      `\n}` +
      `\ncategory must be one of: before_move, moving_day, after_move, utilities, address_change.` +
      `\ndays_before_move: days before move date this should be done (0 = moving day, negative = after move).` +
      `\nInclude 15-25 tasks across all categories. estimated_cost is total moving cost in USD as a number.`;

    const userMessage =
      `I'm moving` +
      `${currentAddress ? ` from ${currentAddress}` : ""}` +
      `${newAddress ? ` to ${newAddress}` : ""}` +
      ` on ${moveDate || "an upcoming date"}.` +
      ` Generate a comprehensive moving checklist and cost estimate.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.4 },
        }),
      },
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    let content: string =
      data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

    // Strip markdown code fences if the model wrapped the JSON
    content = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();

    let parsed: { tasks?: unknown; estimated_cost?: unknown };
    try {
      parsed = JSON.parse(content);
    } catch {
      console.error("moving-checklist: JSON parse failed:", content.slice(0, 300));
      return new Response(JSON.stringify(FALLBACK), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate shape; fall back if malformed
    if (!Array.isArray(parsed.tasks) || typeof parsed.estimated_cost !== "number") {
      console.error("moving-checklist: unexpected shape:", JSON.stringify(parsed).slice(0, 300));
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
