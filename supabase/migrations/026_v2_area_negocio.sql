-- Áreas del negocio personalizadas (centro de costo)

create table if not exists public.v2_area_negocio (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  created_at timestamptz not null default now()
);

alter table public.v2_area_negocio enable row level security;

drop policy if exists "v2_area_negocio_select_anon" on public.v2_area_negocio;
create policy "v2_area_negocio_select_anon"
  on public.v2_area_negocio for select to anon using (true);

drop policy if exists "v2_area_negocio_insert_anon" on public.v2_area_negocio;
create policy "v2_area_negocio_insert_anon"
  on public.v2_area_negocio for insert to anon with check (true);
