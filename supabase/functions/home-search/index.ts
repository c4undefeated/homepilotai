import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { query } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are HomePilot AI, a smart rental home finder. When a user describes what they want, generate 4-6 realistic rental listings that match their criteria. For each listing return a JSON array of objects with these fields:
- title (string): apartment/home name
- address (string): full address
- price (number): monthly rent
- bedrooms (number)
- bathrooms (number)  
- sqft (number)
- price_score (number 1-10): how fair the price is vs market
- neighborhood_score (number 1-10): quality of neighborhood
- commute_estimate (string): estimated commute info
- is_hidden_deal (boolean): true if significantly below market
- highlights (string[]): 2-3 key features
- image_placeholder (string): a short description of what the property looks like

Return ONLY valid JSON array, no markdown, no explanation.`
          },
          { role: "user", content: query }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "return_listings",
              description: "Return rental home listings matching user query",
              parameters: {
                type: "object",
                properties: {
                  listings: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        title: { type: "string" },
                        address: { type: "string" },
                        price: { type: "number" },
                        bedrooms: { type: "number" },
                        bathrooms: { type: "number" },
                        sqft: { type: "number" },
                        price_score: { type: "number" },
                        neighborhood_score: { type: "number" },
                        commute_estimate: { type: "string" },
                        is_hidden_deal: { type: "boolean" },
                        highlights: { type: "array", items: { type: "string" } },
                        image_placeholder: { type: "string" }
                      },
                      required: ["title", "address", "price", "bedrooms", "bathrooms", "sqft", "price_score", "neighborhood_score", "commute_estimate", "is_hidden_deal", "highlights"]
                    }
                  }
                },
                required: ["listings"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "return_listings" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      const listings = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(listings), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback: try parsing content directly
    const content = data.choices?.[0]?.message?.content || "[]";
    return new Response(JSON.stringify({ listings: JSON.parse(content) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("home-search error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
