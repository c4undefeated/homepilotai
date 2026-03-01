import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Catch missing env vars at startup so the error is obvious.
// A missing key causes silent 400 "No API key" / 401 "Invalid JWT" failures
// across every Supabase request, which are hard to trace back to the root cause.
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error(
    `Supabase env vars are not configured correctly.\n` +
    `Required: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY\n` +
    `Received: VITE_SUPABASE_URL=${SUPABASE_URL ?? "(missing)"}, ` +
    `VITE_SUPABASE_ANON_KEY=${SUPABASE_ANON_KEY ? "(set)" : "(missing)"}`
  );
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  },
});
