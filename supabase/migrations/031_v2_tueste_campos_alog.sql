-- Campos extra de tueste v2 + archivos .alog

alter table public.v2_tueste
  add column if not exists temperatura_dia numeric(5, 2);

insert into storage.buckets (id, name, public)
values ('v2-tueste-alog', 'v2-tueste-alog', false)
on conflict (id) do nothing;

create table if not exists public.v2_tueste_alog (
  id uuid primary key default gen_random_uuid(),
  tueste_id uuid not null references public.v2_tueste (id) on delete cascade,
  filename text not null,
  storage_path text not null,
  created_at timestamptz not null default now(),
  constraint v2_tueste_alog_unique unique (tueste_id, storage_path)
);

create index if not exists v2_tueste_alog_tueste_idx
  on public.v2_tueste_alog (tueste_id, created_at desc);

alter table public.v2_tueste_alog enable row level security;

drop policy if exists "v2_tueste_alog_select_anon" on public.v2_tueste_alog;
create policy "v2_tueste_alog_select_anon"
  on public.v2_tueste_alog for select to anon using (true);

drop policy if exists "v2_tueste_alog_insert_anon" on public.v2_tueste_alog;
create policy "v2_tueste_alog_insert_anon"
  on public.v2_tueste_alog for insert to anon with check (true);

drop policy if exists "v2_tueste_alog_delete_anon" on public.v2_tueste_alog;
create policy "v2_tueste_alog_delete_anon"
  on public.v2_tueste_alog for delete to anon using (true);

drop policy if exists "v2_tueste_alog_storage_select_anon" on storage.objects;
create policy "v2_tueste_alog_storage_select_anon"
  on storage.objects for select to anon
  using (bucket_id = 'v2-tueste-alog');

drop policy if exists "v2_tueste_alog_storage_insert_anon" on storage.objects;
create policy "v2_tueste_alog_storage_insert_anon"
  on storage.objects for insert to anon
  with check (bucket_id = 'v2-tueste-alog');

drop policy if exists "v2_tueste_alog_storage_delete_anon" on storage.objects;
create policy "v2_tueste_alog_storage_delete_anon"
  on storage.objects for delete to anon
  using (bucket_id = 'v2-tueste-alog');
