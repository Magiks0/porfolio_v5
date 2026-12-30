#!/bin/sh
# Génère la configuration du front au démarrage du conteneur, à partir de ses
# variables d'environnement (définies dans Coolify). Lancé par l'entrypoint de
# l'image nginx (/docker-entrypoint.d/), avant le démarrage du serveur.
#
# Le fichier est servi sous /env.js (voir nginx.conf) et chargé par
# index.html avant le bundle : une même image fonctionne avec n'importe quel
# projet Supabase, sans rebuild.
#
# Une variable manquante fait échouer le démarrage plutôt que de servir un
# site qui planterait au chargement.
set -eu

OUT="${RUNTIME_CONFIG_OUT:-/tmp/env.js}"

for name in VITE_SUPABASE_URL VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY; do
  eval "value=\${$name:-}"
  if [ -z "$value" ]; then
    echo "runtime-config: variable d'environnement $name manquante" >&2
    exit 1
  fi
done

# Chaîne JSON : échappe \ et ", refuse les retours à la ligne.
json_string() {
  case "$1" in
    *"
"*) echo "runtime-config: retour à la ligne interdit dans une valeur" >&2; exit 1 ;;
  esac
  printf '"%s"' "$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g')"
}

url=$(json_string "$VITE_SUPABASE_URL")
key=$(json_string "$VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY")

cat > "$OUT" <<JS
window.__ENV__ = {
  "VITE_SUPABASE_URL": $url,
  "VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY": $key
};
JS

echo "runtime-config: $OUT généré"
