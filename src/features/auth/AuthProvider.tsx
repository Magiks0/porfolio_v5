import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import supabase from "../../services/supabaseClient";
import { AuthContext, type OAuthProvider } from "./auth-context";

/**
 * Ce dont depend public.is_admin(): l'email et les providers lies au compte.
 * Tant que cette cle ne change pas, le resultat du RPC reste valable.
 */
function adminKey(session: Session | null): string | null {
  if (!session) return null;
  const { id, email, app_metadata } = session.user;
  const providers = [...((app_metadata.providers as string[]) ?? [])].sort(
    (a, b) => a.localeCompare(b),
  );
  return `${id}|${email ?? ""}|${providers.join(",")}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    // Locaux a l'effet (et non des refs): en StrictMode l'effet est monte deux
    // fois, chaque abonnement doit repartir de zero.
    let checkedKey: string | null | undefined;
    let requestId = 0;

    // Seul point d'entree: INITIAL_SESSION est emis a l'abonnement, apres
    // l'echange du code PKCE au retour de GitHub. Pas besoin de getSession().
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);

      // TOKEN_REFRESHED (~1h) et SIGNED_IN (a chaque retour sur l'onglet)
      // gardent le meme compte: on ne revérifie pas et on ne repasse surtout
      // pas en loading, sinon le Dashboard demonte les formulaires en cours.
      const key = adminKey(nextSession);
      if (key === checkedKey) return;
      checkedKey = key;
      const current = ++requestId;

      if (!nextSession) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      // Differe: appeler le client Supabase depuis ce callback peut bloquer
      // sur le verrou d'auth (recommandation de la doc onAuthStateChange).
      setTimeout(async () => {
        const { data, error } = await supabase.rpc("is_admin");
        // Ignore une reponse arrivee apres un changement de compte/deconnexion.
        if (!active || current !== requestId) return;
        if (error) {
          // Echec transitoire (reseau, service indisponible): ne pas garder
          // ce resultat en cache, le prochain evenement (retour sur l'onglet,
          // refresh du token) refera la verification.
          console.error("is_admin a echoue", error);
          checkedKey = undefined;
        }
        setIsAdmin(!error && data === true);
        setLoading(false);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signInWithProvider = useCallback(async (provider: OAuthProvider) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/admin`,
      },
    });
    return error?.message ?? null;
  }, []);

  const signOut = useCallback(async () => {
    // L'etat (session, isAdmin) est mis a jour par l'evenement SIGNED_OUT.
    // En cas d'erreur reseau, auth-js conserve la session: rien a forcer ici.
    const { error } = await supabase.auth.signOut();
    if (error) console.error("Deconnexion impossible", error);
  }, []);

  const value = useMemo(
    () => ({ session, loading, isAdmin, signInWithProvider, signOut }),
    [session, loading, isAdmin, signInWithProvider, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
