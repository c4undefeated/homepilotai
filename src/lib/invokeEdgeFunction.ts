import { supabase } from "@/integrations/supabase/client";

export async function invokeEdgeFunction(name: string, body: any) {
  // Always fetch a fresh session right before calling the function
  let { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    // try one refresh for reliability
    await supabase.auth.refreshSession();
    const res = await supabase.auth.getSession();
    session = res.data.session;
  }
  if (!session?.access_token) {
    throw new Error("No session access_token available for edge function call");
  }
  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${name}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${session.access_token}`,
        "apikey": import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify(body),
    }
  );
  const text = await response.text();
  if (!response.ok) throw new Error(text || `Edge function ${name} failed`);
  return text ? JSON.parse(text) : {};
}
