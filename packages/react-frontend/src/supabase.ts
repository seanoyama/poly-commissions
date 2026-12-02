import { createClient } from "@supabase/supabase-js";

// Retrieve environment variables depending on your framework
import { supabaseKey, supabaseUrl } from "./constants";

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY)."
  );
}

// Initialize the single Supabase client instance
export const supabase = createClient(supabaseUrl, supabaseKey);
