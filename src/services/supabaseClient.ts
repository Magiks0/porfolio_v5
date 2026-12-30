import { createClient } from "@supabase/supabase-js";

type RuntimeEnv = Partial<
  Record<"VITE_SUPABASE_URL" | "VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY", string>
>;

declare global {
  interface Window {
    __ENV__?: RuntimeEnv;
  }
}

// En production (image Docker), /env.js est généré au démarrage du conteneur
// à partir de ses variables d'environnement (Coolify). En développement, il
// est vide et Vite fournit les valeurs via import.meta.env (.env.local).
const runtimeEnv: RuntimeEnv = window.__ENV__ ?? {};

const url = runtimeEnv.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
const key =
  runtimeEnv.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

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
