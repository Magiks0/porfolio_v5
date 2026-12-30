-- SSO admin access.
--
-- Avant: tout compte "authenticated" avait les droits admin complets, et
-- l'inscription email/mot de passe etait ouverte depuis le formulaire public.
-- N'importe qui pouvait donc creer un compte et administrer le portfolio.
--
-- Apres: les droits admin dependent d'une allowlist cote base, verifiee a
-- chaque requete par public.is_admin(). Un visiteur qui se connecte via GitHub
-- obtient une session valide mais aucun droit d'ecriture.

-- 1. Allowlist ------------------------------------------------------------
create table if not exists public.admin_allowlist (
  email      text primary key check (email = lower(email)),
  provider   text not null default 'github',
  note       text,
  created_at timestamptz not null default now()
);

-- RLS active sans aucune policy: la table est injoignable depuis le client
-- (anon comme authenticated). Seuls la service_role et le SQL editor y
-- accedent, donc personne ne peut s'ajouter soi-meme.
alter table public.admin_allowlist enable row level security;

insert into public.admin_allowlist (email, provider, note)
values ('dupaslucas8@gmail.com', 'github', 'owner')
on conflict (email) do nothing;

-- 2. Verification ---------------------------------------------------------
-- security definer: la fonction lit l'allowlist que l'appelant ne peut pas
-- lire. search_path vide + noms qualifies pour eviter tout detournement.
--
-- On exige l'email ET la presence du provider SSO parmi les identites du
-- compte: un inconnu qui s'inscrirait en email/mot de passe avec un email
-- proche n'a pas d'identite GitHub liee, donc pas de droits.
-- On lit app_metadata.providers (le tableau) et non app_metadata.provider:
-- quand Supabase lie une identite GitHub a un compte email deja existant,
-- "provider" reste "email" alors que "providers" contient bien "github".
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_allowlist a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
      and a.provider in (
        select jsonb_array_elements_text(
          coalesce(auth.jwt() -> 'app_metadata' -> 'providers', '[]'::jsonb)
        )
      )
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 3. Projects -------------------------------------------------------------
alter table public.projects enable row level security;

drop policy if exists "Public read projects" on public.projects;
create policy "Public read projects"
  on public.projects
  for select
  using (true);

-- Remplace "Authenticated manage projects" (tout compte connecte).
drop policy if exists "Authenticated manage projects" on public.projects;
drop policy if exists "Admin manage projects" on public.projects;
create policy "Admin manage projects"
  on public.projects
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. Contact messages -----------------------------------------------------
alter table public.contact_messages enable row level security;

drop policy if exists "Public send messages" on public.contact_messages;
create policy "Public send messages"
  on public.contact_messages
  for insert
  with check (true);

drop policy if exists "Authenticated read messages" on public.contact_messages;
drop policy if exists "Admin read messages" on public.contact_messages;
create policy "Admin read messages"
  on public.contact_messages
  for select to authenticated
  using (public.is_admin());

drop policy if exists "Authenticated update messages" on public.contact_messages;
drop policy if exists "Admin update messages" on public.contact_messages;
create policy "Admin update messages"
  on public.contact_messages
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Authenticated delete messages" on public.contact_messages;
drop policy if exists "Admin delete messages" on public.contact_messages;
create policy "Admin delete messages"
  on public.contact_messages
  for delete to authenticated
  using (public.is_admin());
