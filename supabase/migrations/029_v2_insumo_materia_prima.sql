-- Catálogo de insumos / materia prima (v2) + vínculo en lista de materiales

create table if not exists public.v2_insumo_materia_prima (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique,
  unidad_default text,
  created_at timestamptz not null default now()
);

create index if not exists v2_insumo_materia_prima_nombre_idx on public.v2_insumo_materia_prima (nombre);

alter table public.v2_insumo_materia_prima enable row level security;

drop policy if exists "v2_insumo_materia_prima_select_anon" on public.v2_insumo_materia_prima;
create policy "v2_insumo_materia_prima_select_anon"
  on public.v2_insumo_materia_prima for select to anon using (true);

drop policy if exists "v2_insumo_materia_prima_insert_anon" on public.v2_insumo_materia_prima;
create policy "v2_insumo_materia_prima_insert_anon"
  on public.v2_insumo_materia_prima for insert to anon with check (true);

drop policy if exists "v2_insumo_materia_prima_update_anon" on public.v2_insumo_materia_prima;
create policy "v2_insumo_materia_prima_update_anon"
  on public.v2_insumo_materia_prima for update to anon using (true) with check (true);

alter table public.v2_producto_material
  add column if not exists insumo_id uuid references public.v2_insumo_materia_prima (id) on delete set null;

create index if not exists v2_producto_material_insumo_idx on public.v2_producto_material (insumo_id);
