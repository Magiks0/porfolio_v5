# Authentification SSO (GitHub)

L'admin du portfolio (`/admin`) se connecte via GitHub. Il n'y a plus de
formulaire email / mot de passe, et plus d'inscription publique.

## Modèle de sécurité

Trois couches, dont seules les deux premières sont réellement contraignantes :

1. **Allowlist en base** — la table `public.admin_allowlist` liste les couples
   (email, provider) autorisés. Elle a RLS activé *sans aucune policy* : elle
   est donc illisible et non modifiable depuis le navigateur, même connecté.
   Seules la `service_role` et le SQL editor y touchent — personne ne peut
   s'ajouter soi-même.
2. **Policies RLS** — chaque écriture sur `projects`, chaque lecture/écriture
   sur `contacts` (messages du formulaire) et chaque upload dans le bucket `uploads` passe par
   `public.is_admin()`. C'est ça qui protège les données : un inconnu qui se
   connecte avec son propre GitHub obtient une session valide mais zéro droit.
3. **Garde-fou UI** — `Dashboard` appelle le RPC `is_admin` et affiche
   « Accès refusé » si besoin. Purement cosmétique : contourner cet écran ne
   donne accès à rien, la base refuse les requêtes.

`is_admin()` vérifie l'email **et** que le provider autorisé figure dans les
identités du compte (`app_metadata.providers`). Un compte créé en
email/mot de passe avec un email ressemblant n'a pas d'identité GitHub liée,
donc pas de droits.

## Mise en place

### 1. OAuth App côté GitHub

GitHub → Settings → Developer settings → OAuth Apps → New OAuth App :

- **Application name** : au choix (affiché sur l'écran d'autorisation)
- **Homepage URL** : l'URL du portfolio
- **Redirect URIs → Redirect URI** (une seule) :
  `https://epsnutoxnccwpmyjohms.supabase.co/auth/v1/callback`
- **Allow wildcard matching** : décoché (l'URL est exacte, un joker
  permettrait d'envoyer le code d'autorisation vers d'autres chemins)
- **Enable Device Flow** : décoché
- **Expire user access tokens** : coché (le token GitHub expire après 8 h au
  lieu de rester valide jusqu'à révocation ; obligatoire pour les nouvelles
  apps à partir du 5 janvier 2027)

*Register application*, puis sur la page de l'app : noter le **Client ID** et
cliquer *Generate a new client secret* (affiché une seule fois).

Supabase ne demande que le scope `user:email` : l'app ne peut rien faire
d'autre que lire l'identité et les emails du compte.

### 2. Provider côté Supabase

Dashboard → Authentication → Providers → GitHub : activer, coller le Client ID
et le Client secret.

En cas de remplacement d'une OAuth App existante : le compte Supabase est
conservé (Supabase identifie l'utilisateur GitHub par son ID numérique, pas
par l'app). Une fois la connexion validée avec la nouvelle app, supprimer
l'ancienne (Developer settings → OAuth Apps → … → Delete) : ça révoque tous
les tokens qu'elle a émis.

Puis Authentication → URL Configuration :

- **Site URL** : l'URL de production
- **Redirect URLs** : y ajouter `http://localhost:5173/admin` et
  `https://<domaine-prod>/admin` (le code redirige vers
  `${window.location.origin}/admin`)

### 3. Fermer l'ancienne porte

Authentication → Providers → Email : **désactiver** « Enable email provider »
(ou au minimum « Allow new users to sign up »). Sans ça, n'importe qui peut
encore créer un compte — il n'aurait aucun droit admin grâce aux RLS, mais
autant ne pas laisser l'inscription ouverte.

Authentication → Users : supprimer les comptes de test créés à l'époque du
formulaire mot de passe.

### 4. Appliquer les migrations

Dans l'ordre, via le SQL editor du dashboard (ou `supabase db push`) :

- `supabase/migrations/20261105000000_admin_sso.sql`
- `supabase/migrations/20261105000001_uploads_storage_policies.sql`
- `supabase/migrations/20261230000000_contacts_rls.sql`

### 5. Vérifier

```sql
-- doit renvoyer la ligne owner
select * from public.admin_allowlist;
```

Puis se connecter sur `/admin` avec le compte GitHub dont l'email **vérifié**
correspond à l'allowlist. Si GitHub garde l'email en privé, Supabase récupère
quand même l'email principal via le scope `user:email`.

## Ajouter ou retirer un admin

Uniquement via le SQL editor :

```sql
insert into public.admin_allowlist (email, provider, note)
values ('quelquun@example.com', 'github', 'collaborateur');

delete from public.admin_allowlist where email = 'quelquun@example.com';
```

## Ajouter un autre provider (Google, Auth0…)

Le code est paramétré par provider. Pour en ajouter un :

1. Activer le provider dans Supabase (Auth0 s'ajoute comme provider OIDC
   personnalisé).
2. Élargir le type `OAuthProvider` dans `src/features/auth/auth-context.ts`.
3. Ajouter un bouton dans `src/features/auth/LoginScreen.tsx`.
4. Insérer la ligne correspondante dans `admin_allowlist` avec le bon
   `provider` (la valeur telle que Supabase la nomme dans
   `app_metadata.providers`).
