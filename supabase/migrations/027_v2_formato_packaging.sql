-- Formatos / tipos de packaging personalizados (registro de egresos v2)

create table if not exists public.v2_formato_packaging (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  created_at timestamptz not null default now()
);

alter table public.v2_formato_packaging enable row level security;

drop policy if exists "v2_formato_packaging_select_anon" on public.v2_formato_packaging;
create policy "v2_formato_packaging_select_anon"
  on public.v2_formato_packaging for select to anon using (true);

drop policy if exists "v2_formato_packaging_insert_anon" on public.v2_formato_packaging;
create policy "v2_formato_packaging_insert_anon"
  on public.v2_formato_packaging for insert to anon with check (true);
