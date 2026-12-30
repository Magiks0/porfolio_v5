-- Bucket "uploads": lecture publique (les images de projets sont affichees sur
-- le portfolio), ecriture reservee a l'admin de l'allowlist.
insert into storage.buckets (id, name, public)
values ('uploads', 'uploads', true)
on conflict (id) do nothing;

drop policy if exists "Public read uploads" on storage.objects;
create policy "Public read uploads"
  on storage.objects
  for select
  using (bucket_id = 'uploads');

drop policy if exists "Admin upload uploads" on storage.objects;
create policy "Admin upload uploads"
  on storage.objects
  for insert to authenticated
  with check (bucket_id = 'uploads' and public.is_admin());

drop policy if exists "Admin update uploads" on storage.objects;
create policy "Admin update uploads"
  on storage.objects
  for update to authenticated
  using (bucket_id = 'uploads' and public.is_admin())
  with check (bucket_id = 'uploads' and public.is_admin());

drop policy if exists "Admin delete uploads" on storage.objects;
create policy "Admin delete uploads"
  on storage.objects
  for delete to authenticated
  using (bucket_id = 'uploads' and public.is_admin());
