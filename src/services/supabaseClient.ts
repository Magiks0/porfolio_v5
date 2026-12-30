import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

if (!url || !key) {
  throw new Error(
    "VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY sont requis"
  );
}

const supabase = createClient(url, key, {
  auth: {
    // PKCE: le code d'autorisation est echange contre une session via un
    // verifier qui ne quitte jamais le navigateur, donc rien d'exploitable
    // ne transite dans l'URL de retour.
    flowType: "pkce",
    detectSessionInUrl: true,
    persistSession: true,
    autoRefreshToken: true,
  },
});

export default supabase;
