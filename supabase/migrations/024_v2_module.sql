-- Módulo v2: tablas nuevas con prefijo v2_ (no altera inventario existente).
-- Ejecutar en Supabase cuando empieces a usar /dashboard/v2

create table if not exists public.v2_meta (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists v2_meta_updated_at on public.v2_meta;
create trigger v2_meta_updated_at
  before update on public.v2_meta
  for each row execute function public.set_updated_at();

alter table public.v2_meta enable row level security;

drop policy if exists "v2_meta_select_anon" on public.v2_meta;
create policy "v2_meta_select_anon"
  on public.v2_meta for select to anon using (true);

drop policy if exists "v2_meta_insert_anon" on public.v2_meta;
create policy "v2_meta_insert_anon"
  on public.v2_meta for insert to anon with check (true);

drop policy if exists "v2_meta_update_anon" on public.v2_meta;
create policy "v2_meta_update_anon"
  on public.v2_meta for update to anon using (true) with check (true);

drop policy if exists "v2_meta_delete_anon" on public.v2_meta;
create policy "v2_meta_delete_anon"
  on public.v2_meta for delete to anon using (true);

insert into public.v2_meta (key, value)
values ('module', '{"name":"v2","version":1}'::jsonb)
on conflict (key) do nothing;
