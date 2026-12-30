-- Messages du formulaire de contact: table public.contacts.
--
-- C'est la table reellement utilisee par le formulaire (Contact.tsx) et par
-- l'inbox admin (MessagesManager.tsx, Overview.tsx). La migration
-- 20261105000000_admin_sso.sql ne protegeait que public.contact_messages.
--
--   visiteur (anon) et compte connecte -> INSERT uniquement
--   admin (public.is_admin())          -> SELECT / UPDATE / DELETE
--
-- A appliquer APRES 20261105000000_admin_sso.sql (definit public.is_admin()).

alter table public.contacts enable row level security;

-- Les policies permissives se combinent en OU: une ancienne policy large
-- (ex. "using (true)" pour authenticated) laisserait la table ouverte malgre
-- les nouvelles. On les retire donc toutes, quel que soit leur nom.
do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'contacts'
  loop
    execute format('drop policy %I on public.contacts', p.policyname);
  end loop;
end
$$;

-- Privileges de table (RLS filtre ensuite les lignes). anon ne garde que
-- l'insertion, meme si une policy etait ajoutee par erreur plus tard.
revoke select, update, delete on public.contacts from anon;
grant insert on public.contacts to anon, authenticated;
grant select, update, delete on public.contacts to authenticated;

create policy "Public send contacts"
  on public.contacts
  for insert to anon, authenticated
  with check (true);

create policy "Admin read contacts"
  on public.contacts
  for select to authenticated
  using (public.is_admin());

create policy "Admin update contacts"
  on public.contacts
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admin delete contacts"
  on public.contacts
  for delete to authenticated
  using (public.is_admin());
