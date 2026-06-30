-- Registro de egresos v2
-- Modelo híbrido:
--   1) v2_egreso          → cabecera común (listados, reportes, filtros por operación)
--   2) v2_egreso_cafe_verde → extensión 1:1 para trazabilidad de lote (consultas ricas)
--   3) detalle (jsonb)    → payload de insumo, activo, servicio y genérico
-- Cuando un tipo crezca (ej. activos con depreciación), agregar v2_egreso_activo_fijo sin tocar lo existente.

create table if not exists public.v2_egreso (
  id uuid primary key default gen_random_uuid(),
  tipo_operacion text not null check (
    tipo_operacion in (
      'capital_productivo',
      'insumos_materia_prima',
      'mercaderia_reventa',
      'gastos_operativos',
      'servicios_contratados',
      'capital_humano',
      'logistica_transporte',
      'comercial_ventas',
      'administracion_gestion',
      'financieros',
      'impuestos_tasas',
      'mantenimiento_reparaciones',
      'investigacion_desarrollo',
      'grano_verde',
      'otros'
    )
  ),
  formulario text not null check (
    formulario in (
      'cafe_verde',
      'insumo_productivo',
      'activo_fijo',
      'servicio',
      'generico'
    )
  ),
  descripcion text not null,
  unidad_medida text not null,
  cantidad numeric(14, 4) not null check (cantidad > 0),
  tipo_producto text not null,
  fecha_egreso date,
  monto_total numeric(14, 2) check (monto_total is null or monto_total >= 0),
  moneda text check (moneda is null or moneda in ('ARS', 'USD')),
  proveedor text,
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists v2_egreso_tipo_operacion_idx on public.v2_egreso (tipo_operacion);
create index if not exists v2_egreso_formulario_idx on public.v2_egreso (formulario);
create index if not exists v2_egreso_fecha_egreso_idx on public.v2_egreso (fecha_egreso desc);
create index if not exists v2_egreso_created_at_idx on public.v2_egreso (created_at desc);
create index if not exists v2_egreso_detalle_gin on public.v2_egreso using gin (detalle);

drop trigger if exists v2_egreso_updated_at on public.v2_egreso;
create trigger v2_egreso_updated_at
  before update on public.v2_egreso
  for each row execute function public.set_updated_at();

alter table public.v2_egreso enable row level security;

drop policy if exists "v2_egreso_select_anon" on public.v2_egreso;
create policy "v2_egreso_select_anon"
  on public.v2_egreso for select to anon using (true);

drop policy if exists "v2_egreso_insert_anon" on public.v2_egreso;
create policy "v2_egreso_insert_anon"
  on public.v2_egreso for insert to anon with check (true);

drop policy if exists "v2_egreso_update_anon" on public.v2_egreso;
create policy "v2_egreso_update_anon"
  on public.v2_egreso for update to anon using (true) with check (true);

drop policy if exists "v2_egreso_delete_anon" on public.v2_egreso;
create policy "v2_egreso_delete_anon"
  on public.v2_egreso for delete to anon using (true);

-- Extensión café verde (única tabla especializada por ahora)
create table if not exists public.v2_egreso_cafe_verde (
  egreso_id uuid primary key references public.v2_egreso (id) on delete cascade,
  lote_interno text not null,
  origen text not null,
  region text,
  productor text not null,
  finca text,
  variedad text not null,
  proceso text not null,
  cosecha text,
  altitud_msnm numeric(8, 2),
  humedad_pct numeric(5, 2),
  actividad_agua numeric(4, 3),
  densidad_g_l numeric(8, 2),
  puntaje_sca numeric(4, 1),
  precio_por_kg numeric(14, 4) not null check (precio_por_kg >= 0),
  moneda_precio text not null default 'USD' check (moneda_precio in ('ARS', 'USD')),
  kilos_recibidos numeric(14, 4) not null check (kilos_recibidos > 0),
  importador text,
  numero_factura text,
  certificados jsonb not null default '[]'::jsonb,
  notas_calidad text,
  notas_trazabilidad text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists v2_egreso_cafe_verde_lote_interno_key
  on public.v2_egreso_cafe_verde (lote_interno);

create index if not exists v2_egreso_cafe_verde_origen_idx
  on public.v2_egreso_cafe_verde (origen);

create index if not exists v2_egreso_cafe_verde_productor_idx
  on public.v2_egreso_cafe_verde (productor);

drop trigger if exists v2_egreso_cafe_verde_updated_at on public.v2_egreso_cafe_verde;
create trigger v2_egreso_cafe_verde_updated_at
  before update on public.v2_egreso_cafe_verde
  for each row execute function public.set_updated_at();

alter table public.v2_egreso_cafe_verde enable row level security;

drop policy if exists "v2_egreso_cafe_verde_select_anon" on public.v2_egreso_cafe_verde;
create policy "v2_egreso_cafe_verde_select_anon"
  on public.v2_egreso_cafe_verde for select to anon using (true);

drop policy if exists "v2_egreso_cafe_verde_insert_anon" on public.v2_egreso_cafe_verde;
create policy "v2_egreso_cafe_verde_insert_anon"
  on public.v2_egreso_cafe_verde for insert to anon with check (true);

drop policy if exists "v2_egreso_cafe_verde_update_anon" on public.v2_egreso_cafe_verde;
create policy "v2_egreso_cafe_verde_update_anon"
  on public.v2_egreso_cafe_verde for update to anon using (true) with check (true);

drop policy if exists "v2_egreso_cafe_verde_delete_anon" on public.v2_egreso_cafe_verde;
create policy "v2_egreso_cafe_verde_delete_anon"
  on public.v2_egreso_cafe_verde for delete to anon using (true);

-- Tipos de producto custom (reemplaza localStorage cuando se persiste en servidor)
create table if not exists public.v2_tipo_producto (
  id uuid primary key default gen_random_uuid(),
  tipo_operacion text not null,
  nombre text not null,
  created_at timestamptz not null default now(),
  unique (tipo_operacion, nombre)
);

alter table public.v2_tipo_producto enable row level security;

drop policy if exists "v2_tipo_producto_select_anon" on public.v2_tipo_producto;
create policy "v2_tipo_producto_select_anon"
  on public.v2_tipo_producto for select to anon using (true);

drop policy if exists "v2_tipo_producto_insert_anon" on public.v2_tipo_producto;
create policy "v2_tipo_producto_insert_anon"
  on public.v2_tipo_producto for insert to anon with check (true);
