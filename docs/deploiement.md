# Déploiement (Docker + Coolify)

## Chaîne

1. Push sur `demo` ou `master` → le workflow `.github/workflows/docker.yml`
   construit l'image et la pousse sur GitHub Container Registry :
   - `demo`   → `ghcr.io/magiks0/portfolio-demo`
   - `master` → `ghcr.io/magiks0/portfolio`

   Tags : `latest` et `sha-<commit>` (pour revenir à une version précise).
2. Coolify déploie l'image et lui fournit sa configuration en variables
   d'environnement.

## Configuration : dans Coolify, pas dans GitHub

L'image ne contient **aucune** valeur Supabase. Au démarrage du conteneur,
`docker/runtime-config.sh` lit les variables d'environnement et génère
`/env.js`, chargé par la page avant le bundle. La même image fonctionne donc
avec n'importe quel projet Supabase, sans rebuild.

Variables à définir dans chaque application Coolify (demo et prod) :

| Variable | Valeur |
|---|---|
| `VITE_SUPABASE_URL` | URL du projet Supabase de l'environnement |
| `VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | clé *publishable* de ce projet |

Ce sont des valeurs publiques (elles sont lues par le navigateur). Ne jamais
y mettre la clé `service_role`.

Si une variable manque, le conteneur **refuse de démarrer** (message
`runtime-config: variable d'environnement … manquante` dans les logs) plutôt
que de servir un site qui planterait au chargement.

Un changement de variable s'applique au **redémarrage** du conteneur, sans
rebuild.

## Application Coolify

- Source : *Docker Image* — `ghcr.io/magiks0/portfolio-demo:latest` (demo) ou
  `ghcr.io/magiks0/portfolio:latest` (prod)
- Port exposé : `8080`
- Healthcheck : `GET /healthz` (déjà déclaré dans l'image)
- Si le package GHCR est privé : ajouter dans Coolify un registre `ghcr.io`
  avec un token GitHub ayant le droit `read:packages`

## En local

```sh
# Développement (Vite + HMR), valeurs lues dans .env.local
docker compose -f docker-compose.dev.yml watch

# Image de production
docker compose --env-file .env.local up --build
```
