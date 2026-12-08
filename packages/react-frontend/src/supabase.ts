import { createClient } from "@supabase/supabase-js";

// Retrieve environment variables depending on your framework
import { supabaseUrl, supabaseAnonKey } from "./constants";

// Initialize the single Supabase client instance
export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);
