import { useState } from "react";
import { Github, ShieldCheck } from "lucide-react";
import { useAuth } from "./useAuth";

export default function LoginScreen() {
  const { signInWithProvider } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleGithub() {
    setError(null);
    setLoading(true);
    const message = await signInWithProvider("github");
    if (message) {
      setError(message);
      setLoading(false);
    }
    // Pas de setLoading(false) en cas de succes: la page part vers GitHub.
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="w-full max-w-md bg-white/70 dark:bg-dark-card/70 backdrop-blur-md rounded-2xl shadow-lg p-10 flex flex-col gap-7">
        <div>
          <h1 className="text-3xl font-semibold text-ink dark:text-dark-ink">
            Administration
          </h1>
          <p className="text-ink-muted dark:text-dark-ink-muted mt-1">
            Accès réservé. Connectez-vous avec votre compte GitHub.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGithub}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#2C2C2C] text-white font-semibold py-3 transition-colors hover:bg-black disabled:opacity-50 dark:bg-dark-ink dark:text-dark-bg dark:hover:bg-white"
        >
          <Github size={18} />
          {loading ? "Redirection..." : "Continuer avec GitHub"}
        </button>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <p className="inline-flex items-start gap-2 text-xs text-ink-muted dark:text-dark-ink-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0" />
          Seuls les comptes autorisés obtiennent les droits d'administration.
          Les autres connexions n'ont aucun accès aux données.
        </p>
      </div>
    </div>
  );
}
