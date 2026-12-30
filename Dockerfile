# syntax=docker/dockerfile:1.7

# ---------------------------------------------------------------------------
# Stage 1 : dépendances (couche mise en cache tant que package*.json ne change pas)
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
# --ignore-scripts : aucun script postinstall d'une dépendance ne s'exécute.
# Les binaires natifs (esbuild, rollup, tailwind, lightningcss) arrivent par
# optionalDependencies et n'en ont pas besoin.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund --ignore-scripts

# ---------------------------------------------------------------------------
# Stage dev : serveur Vite avec HMR (utilisé par docker-compose.dev.yml)
# Les sources sont ensuite synchronisées en direct par `docker compose watch`.
# ---------------------------------------------------------------------------
FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173", "--strictPort"]

# ---------------------------------------------------------------------------
# Stage 2 : build Vite
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

# Vite remplace import.meta.env.VITE_* au moment du build : ces valeurs sont
# donc figées dans le bundle JS. Ce sont des clés publiques (publishable key),
# ne jamais passer de clé secrète / service_role ici.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
    VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY=$VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY

COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Sans ces valeurs, le site compilerait mais planterait au chargement.
RUN test -n "$VITE_SUPABASE_URL" && test -n "$VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY" \
    || { echo "VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY sont requis (--build-arg)" >&2; exit 1; }
RUN npm run build

# ---------------------------------------------------------------------------
# Stage 3 : runtime — nginx non-root, uniquement les fichiers statiques
# ---------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
# Fichiers possédés par root, lisibles mais non modifiables par l'utilisateur
# nginx qui fait tourner le serveur.
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
USER nginx

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
