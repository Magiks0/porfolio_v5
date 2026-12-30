import { createContext } from "react";
import type { Session } from "@supabase/supabase-js";

export type OAuthProvider = "github";

export interface AuthContextValue {
  session: Session | null;
  /** Session chargee et droits admin verifies. */
  loading: boolean;
  /**
   * Resultat de public.is_admin() cote base. Sert uniquement a afficher la
   * bonne vue: les droits reels sont imposes par les policies RLS.
   */
  isAdmin: boolean;
  signInWithProvider: (provider: OAuthProvider) => Promise<string | null>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
