import { supabase } from "@/integrations/supabase/client";

/**
 * Invoke a Supabase Edge Function with an explicit Authorization header.
 *
 * supabase.functions.invoke() relies on the SDK's internal session state,
 * which may not be populated yet when admin pages call it on mount.
 * This helper fetches the session explicitly before every call so the
 * Bearer token is always present, eliminating 401 "Invalid JWT" errors.
 *
 * Throws if:
 *  - No session is available (user not authenticated)
 *  - The function returns a non-OK HTTP status
 */
export async function invokeFunction(name: string, body: unknown): Promise<any> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error("No Supabase session available when calling edge function");
  }

  const res = await fetch(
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

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Edge function error (${res.status}): ${text}`);
  }

  return res.json();
}
