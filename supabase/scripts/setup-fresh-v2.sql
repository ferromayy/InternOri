-- =====================================================================
-- InternOri v2 — Setup completo para una base de datos NUEVA (vacía)
-- =====================================================================
-- Pegá TODO este archivo en el SQL Editor de Supabase y ejecutalo una vez.
-- Incluye la función auxiliar set_updated_at() (definida originalmente en
-- la migración 002 del módulo legacy) y todas las migraciones v2 (024-038).
-- Es idempotente: se puede volver a ejecutar sin romper nada.
-- =====================================================================

-- --- Función auxiliar usada por los triggers updated_at de todas las tablas
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;



-- =====================================================================
-- 024_v2_module.sql
-- =====================================================================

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


-- =====================================================================
-- 025_v2_registro_egresos.sql
-- =====================================================================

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


-- =====================================================================
-- 026_v2_area_negocio.sql
-- =====================================================================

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


-- =====================================================================
-- 027_v2_formato_packaging.sql
-- =====================================================================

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


-- =====================================================================
-- 028_v2_productos_servicios.sql
-- =====================================================================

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


-- =====================================================================
-- 029_v2_insumo_materia_prima.sql
-- =====================================================================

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


-- =====================================================================
-- 030_v2_produccion_tueste.sql
-- =====================================================================

-- Producción v2 → registro de tueste (vinculado a egresos de café verde)

create table if not exists public.v2_tueste (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  egreso_id uuid not null references public.v2_egreso (id) on delete restrict,
  lote_interno text not null,
  fecha_tueste date not null,
  perfil text not null,
  kg_verde_entrada numeric(14, 4) not null check (kg_verde_entrada > 0),
  kg_tostado_salida numeric(14, 4) not null check (kg_tostado_salida > 0),
  merma_kg numeric(14, 4) generated always as (kg_verde_entrada - kg_tostado_salida) stored,
  notas text,
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint v2_tueste_merma_ok check (kg_tostado_salida <= kg_verde_entrada)
);

create index if not exists v2_tueste_egreso_idx on public.v2_tueste (egreso_id);
create index if not exists v2_tueste_fecha_idx on public.v2_tueste (fecha_tueste desc);
create index if not exists v2_tueste_created_at_idx on public.v2_tueste (created_at desc);

drop trigger if exists v2_tueste_updated_at on public.v2_tueste;
create trigger v2_tueste_updated_at
  before update on public.v2_tueste
  for each row execute function public.set_updated_at();

alter table public.v2_tueste enable row level security;

drop policy if exists "v2_tueste_select_anon" on public.v2_tueste;
create policy "v2_tueste_select_anon"
  on public.v2_tueste for select to anon using (true);

drop policy if exists "v2_tueste_insert_anon" on public.v2_tueste;
create policy "v2_tueste_insert_anon"
  on public.v2_tueste for insert to anon with check (true);

drop policy if exists "v2_tueste_update_anon" on public.v2_tueste;
create policy "v2_tueste_update_anon"
  on public.v2_tueste for update to anon using (true) with check (true);

drop policy if exists "v2_tueste_delete_anon" on public.v2_tueste;
create policy "v2_tueste_delete_anon"
  on public.v2_tueste for delete to anon using (true);


-- =====================================================================
-- 031_v2_tueste_campos_alog.sql
-- =====================================================================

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


-- =====================================================================
-- 032_v2_fraccionado.sql
-- =====================================================================

-- Producción v2 → fraccionado (empaque del café tostado desde un tueste)

create table if not exists public.v2_fraccionado (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  tueste_id uuid not null references public.v2_tueste (id) on delete restrict,
  lote_interno text not null,
  perfil text not null,
  fecha_fraccionado date not null,
  formato text not null,
  peso_unidad_gr numeric(14, 2) not null check (peso_unidad_gr > 0),
  cantidad_unidades integer not null check (cantidad_unidades > 0),
  kg_tostado_usado numeric(14, 4) not null check (kg_tostado_usado > 0),
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists v2_fraccionado_tueste_idx on public.v2_fraccionado (tueste_id);
create index if not exists v2_fraccionado_fecha_idx on public.v2_fraccionado (fecha_fraccionado desc);
create index if not exists v2_fraccionado_created_at_idx on public.v2_fraccionado (created_at desc);

drop trigger if exists v2_fraccionado_updated_at on public.v2_fraccionado;
create trigger v2_fraccionado_updated_at
  before update on public.v2_fraccionado
  for each row execute function public.set_updated_at();

alter table public.v2_fraccionado enable row level security;

drop policy if exists "v2_fraccionado_select_anon" on public.v2_fraccionado;
create policy "v2_fraccionado_select_anon"
  on public.v2_fraccionado for select to anon using (true);

drop policy if exists "v2_fraccionado_insert_anon" on public.v2_fraccionado;
create policy "v2_fraccionado_insert_anon"
  on public.v2_fraccionado for insert to anon with check (true);

drop policy if exists "v2_fraccionado_update_anon" on public.v2_fraccionado;
create policy "v2_fraccionado_update_anon"
  on public.v2_fraccionado for update to anon using (true) with check (true);

drop policy if exists "v2_fraccionado_delete_anon" on public.v2_fraccionado;
create policy "v2_fraccionado_delete_anon"
  on public.v2_fraccionado for delete to anon using (true);


-- =====================================================================
-- 033_v2_fraccionado_producto.sql
-- =====================================================================

-- Fraccionado v2 → vínculo con producto del catálogo (Por comprar)

alter table public.v2_fraccionado
  add column if not exists producto_id uuid references public.v2_producto_servicio (id) on delete restrict;

create index if not exists v2_fraccionado_producto_idx
  on public.v2_fraccionado (producto_id);


-- =====================================================================
-- 034_v2_producto_packaging_hecho.sql
-- =====================================================================

-- Packaging hecho por producto (cantidades acumuladas por formato existente en v2)

create table if not exists public.v2_producto_packaging_hecho (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.v2_producto_servicio (id) on delete cascade,
  formato_packaging_id uuid references public.v2_formato_packaging (id) on delete set null,
  formato text not null,
  cantidad numeric(14, 4) not null default 0 check (cantidad >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (producto_id, formato)
);

create index if not exists v2_producto_packaging_hecho_producto_idx
  on public.v2_producto_packaging_hecho (producto_id);

drop trigger if exists v2_producto_packaging_hecho_updated_at on public.v2_producto_packaging_hecho;
create trigger v2_producto_packaging_hecho_updated_at
  before update on public.v2_producto_packaging_hecho
  for each row execute function public.set_updated_at();

alter table public.v2_producto_packaging_hecho enable row level security;

drop policy if exists "v2_producto_packaging_hecho_select_anon" on public.v2_producto_packaging_hecho;
create policy "v2_producto_packaging_hecho_select_anon"
  on public.v2_producto_packaging_hecho for select to anon using (true);

drop policy if exists "v2_producto_packaging_hecho_insert_anon" on public.v2_producto_packaging_hecho;
create policy "v2_producto_packaging_hecho_insert_anon"
  on public.v2_producto_packaging_hecho for insert to anon with check (true);

drop policy if exists "v2_producto_packaging_hecho_update_anon" on public.v2_producto_packaging_hecho;
create policy "v2_producto_packaging_hecho_update_anon"
  on public.v2_producto_packaging_hecho for update to anon using (true) with check (true);

drop policy if exists "v2_producto_packaging_hecho_delete_anon" on public.v2_producto_packaging_hecho;
create policy "v2_producto_packaging_hecho_delete_anon"
  on public.v2_producto_packaging_hecho for delete to anon using (true);


-- =====================================================================
-- 035_v2_packaging_hecho_negativo.sql
-- =====================================================================

-- Permitir cantidades negativas en packaging hecho (consumo por fraccionado sin stock)

alter table public.v2_producto_packaging_hecho
  drop constraint if exists v2_producto_packaging_hecho_cantidad_check;


-- =====================================================================
-- 036_v2_producto_tostado_hecho.sql
-- =====================================================================

-- Café tostado hecho por producto (kg acumulados por tueste de origen)

create table if not exists public.v2_producto_tostado_hecho (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.v2_producto_servicio (id) on delete cascade,
  tueste_id uuid not null references public.v2_tueste (id) on delete restrict,
  lote_interno text not null,
  perfil text not null,
  cantidad_kg numeric(14, 4) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (producto_id, tueste_id)
);

create index if not exists v2_producto_tostado_hecho_producto_idx
  on public.v2_producto_tostado_hecho (producto_id);

create index if not exists v2_producto_tostado_hecho_tueste_idx
  on public.v2_producto_tostado_hecho (tueste_id);

drop trigger if exists v2_producto_tostado_hecho_updated_at on public.v2_producto_tostado_hecho;
create trigger v2_producto_tostado_hecho_updated_at
  before update on public.v2_producto_tostado_hecho
  for each row execute function public.set_updated_at();

alter table public.v2_producto_tostado_hecho enable row level security;

drop policy if exists "v2_producto_tostado_hecho_select_anon" on public.v2_producto_tostado_hecho;
create policy "v2_producto_tostado_hecho_select_anon"
  on public.v2_producto_tostado_hecho for select to anon using (true);

drop policy if exists "v2_producto_tostado_hecho_insert_anon" on public.v2_producto_tostado_hecho;
create policy "v2_producto_tostado_hecho_insert_anon"
  on public.v2_producto_tostado_hecho for insert to anon with check (true);

drop policy if exists "v2_producto_tostado_hecho_update_anon" on public.v2_producto_tostado_hecho;
create policy "v2_producto_tostado_hecho_update_anon"
  on public.v2_producto_tostado_hecho for update to anon using (true) with check (true);

drop policy if exists "v2_producto_tostado_hecho_delete_anon" on public.v2_producto_tostado_hecho;
create policy "v2_producto_tostado_hecho_delete_anon"
  on public.v2_producto_tostado_hecho for delete to anon using (true);


-- =====================================================================
-- 037_v2_hecho_salidas.sql
-- =====================================================================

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


-- =====================================================================
-- 038_drop_producto_tostado_hecho.sql
-- =====================================================================

-- El café tostado se descuenta del tueste en Producción (v2_fraccionado), no por producto.

drop table if exists public.v2_producto_tostado_salida cascade;
drop table if exists public.v2_producto_tostado_hecho cascade;
