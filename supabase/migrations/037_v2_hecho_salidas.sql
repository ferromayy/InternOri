-- Registro de salidas por fraccionado (packaging hecho y café tostado hecho)

create table if not exists public.v2_producto_packaging_salida (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.v2_producto_servicio (id) on delete cascade,
  fraccionado_id uuid references public.v2_fraccionado (id) on delete set null,
  formato text not null,
  formato_packaging_id uuid references public.v2_formato_packaging (id) on delete set null,
  cantidad numeric(14, 4) not null check (cantidad > 0),
  created_at timestamptz not null default now()
);

create index if not exists v2_producto_packaging_salida_producto_idx
  on public.v2_producto_packaging_salida (producto_id, created_at desc);

create table if not exists public.v2_producto_tostado_salida (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.v2_producto_servicio (id) on delete cascade,
  fraccionado_id uuid references public.v2_fraccionado (id) on delete set null,
  tueste_id uuid not null references public.v2_tueste (id) on delete restrict,
  lote_interno text not null,
  perfil text not null,
  cantidad_kg numeric(14, 4) not null check (cantidad_kg > 0),
  created_at timestamptz not null default now()
);

create index if not exists v2_producto_tostado_salida_producto_idx
  on public.v2_producto_tostado_salida (producto_id, created_at desc);

alter table public.v2_producto_packaging_salida enable row level security;
alter table public.v2_producto_tostado_salida enable row level security;

drop policy if exists "v2_producto_packaging_salida_select_anon" on public.v2_producto_packaging_salida;
create policy "v2_producto_packaging_salida_select_anon"
  on public.v2_producto_packaging_salida for select to anon using (true);

drop policy if exists "v2_producto_packaging_salida_insert_anon" on public.v2_producto_packaging_salida;
create policy "v2_producto_packaging_salida_insert_anon"
  on public.v2_producto_packaging_salida for insert to anon with check (true);

drop policy if exists "v2_producto_tostado_salida_select_anon" on public.v2_producto_tostado_salida;
create policy "v2_producto_tostado_salida_select_anon"
  on public.v2_producto_tostado_salida for select to anon using (true);

drop policy if exists "v2_producto_tostado_salida_insert_anon" on public.v2_producto_tostado_salida;
create policy "v2_producto_tostado_salida_insert_anon"
  on public.v2_producto_tostado_salida for insert to anon with check (true);
