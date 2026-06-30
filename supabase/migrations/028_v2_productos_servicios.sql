-- Productos y servicios v2 (catálogo + lista de materiales / BOM)

create table if not exists public.v2_producto_servicio (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('producto', 'servicio')),
  nombre text not null,
  codigo text,
  descripcion text,
  unidad_medida text not null,
  activo boolean not null default true,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists v2_producto_servicio_tipo_idx on public.v2_producto_servicio (tipo);
create index if not exists v2_producto_servicio_nombre_idx on public.v2_producto_servicio (nombre);
create index if not exists v2_producto_servicio_activo_idx on public.v2_producto_servicio (activo);
create unique index if not exists v2_producto_servicio_codigo_key
  on public.v2_producto_servicio (codigo)
  where codigo is not null and codigo <> '';

drop trigger if exists v2_producto_servicio_updated_at on public.v2_producto_servicio;
create trigger v2_producto_servicio_updated_at
  before update on public.v2_producto_servicio
  for each row execute function public.set_updated_at();

alter table public.v2_producto_servicio enable row level security;

drop policy if exists "v2_producto_servicio_select_anon" on public.v2_producto_servicio;
create policy "v2_producto_servicio_select_anon"
  on public.v2_producto_servicio for select to anon using (true);

drop policy if exists "v2_producto_servicio_insert_anon" on public.v2_producto_servicio;
create policy "v2_producto_servicio_insert_anon"
  on public.v2_producto_servicio for insert to anon with check (true);

drop policy if exists "v2_producto_servicio_update_anon" on public.v2_producto_servicio;
create policy "v2_producto_servicio_update_anon"
  on public.v2_producto_servicio for update to anon using (true) with check (true);

drop policy if exists "v2_producto_servicio_delete_anon" on public.v2_producto_servicio;
create policy "v2_producto_servicio_delete_anon"
  on public.v2_producto_servicio for delete to anon using (true);

-- Lista de materiales (BOM) por producto/servicio
create table if not exists public.v2_producto_material (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.v2_producto_servicio (id) on delete cascade,
  material text not null,
  cantidad numeric(14, 4) not null check (cantidad > 0),
  unidad text not null,
  orden integer not null default 0,
  notas text,
  created_at timestamptz not null default now()
);

create index if not exists v2_producto_material_producto_idx
  on public.v2_producto_material (producto_id, orden);

alter table public.v2_producto_material enable row level security;

drop policy if exists "v2_producto_material_select_anon" on public.v2_producto_material;
create policy "v2_producto_material_select_anon"
  on public.v2_producto_material for select to anon using (true);

drop policy if exists "v2_producto_material_insert_anon" on public.v2_producto_material;
create policy "v2_producto_material_insert_anon"
  on public.v2_producto_material for insert to anon with check (true);

drop policy if exists "v2_producto_material_update_anon" on public.v2_producto_material;
create policy "v2_producto_material_update_anon"
  on public.v2_producto_material for update to anon using (true) with check (true);

drop policy if exists "v2_producto_material_delete_anon" on public.v2_producto_material;
create policy "v2_producto_material_delete_anon"
  on public.v2_producto_material for delete to anon using (true);
