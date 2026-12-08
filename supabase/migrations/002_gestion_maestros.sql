-- =====================================================================
-- Orí Gestión — 002: maestros (categorías, elementos, proveedores, etc.)
-- =====================================================================
-- Requisito: 001_gestion_schema.sql ya ejecutado + schema gestion expuesto
-- Pegá en SQL Editor → Run
-- =====================================================================

-- Categorías (nivel 2 del registro; configurables)
create table if not exists gestion.categoria (
  id uuid primary key default gen_random_uuid(),
  tipo_operacion_id uuid not null references gestion.tipo_operacion (id),
  codigo text not null,
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tipo_operacion_id, codigo)
);

drop trigger if exists gestion_categoria_updated_at on gestion.categoria;
create trigger gestion_categoria_updated_at
  before update on gestion.categoria
  for each row execute function gestion.set_updated_at();

alter table gestion.categoria enable row level security;
drop policy if exists gestion_categoria_all on gestion.categoria;
create policy gestion_categoria_all on gestion.categoria for all using (true) with check (true);

-- Subcategorías (nivel 3)
create table if not exists gestion.subcategoria (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid not null references gestion.categoria (id) on delete cascade,
  codigo text not null,
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (categoria_id, codigo)
);

drop trigger if exists gestion_subcategoria_updated_at on gestion.subcategoria;
create trigger gestion_subcategoria_updated_at
  before update on gestion.subcategoria
  for each row execute function gestion.set_updated_at();

alter table gestion.subcategoria enable row level security;
drop policy if exists gestion_subcategoria_all on gestion.subcategoria;
create policy gestion_subcategoria_all on gestion.subcategoria for all using (true) with check (true);

-- Elementos reutilizables (catálogo central)
create table if not exists gestion.elemento (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  tipo_elemento text not null default 'insumo',
  -- tipo_elemento libre/controlado en app: cafe_verde, cafe_tostado, packaging, insumo, servicio, herramienta, maquinaria, otro
  unidad_medida_id uuid references gestion.unidad_medida (id),
  codigo text,
  activo boolean not null default true,
  stock_minimo numeric(18, 4),
  attrs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists gestion_elemento_codigo_uidx
  on gestion.elemento (codigo)
  where codigo is not null and codigo <> '';

create index if not exists gestion_elemento_nombre_idx
  on gestion.elemento (lower(nombre));

drop trigger if exists gestion_elemento_updated_at on gestion.elemento;
create trigger gestion_elemento_updated_at
  before update on gestion.elemento
  for each row execute function gestion.set_updated_at();

alter table gestion.elemento enable row level security;
drop policy if exists gestion_elemento_all on gestion.elemento;
create policy gestion_elemento_all on gestion.elemento for all using (true) with check (true);

-- Proveedores
create table if not exists gestion.proveedor (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  cuit text,
  email text,
  telefono text,
  direccion text,
  notas text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_proveedor_nombre_idx on gestion.proveedor (lower(nombre));

drop trigger if exists gestion_proveedor_updated_at on gestion.proveedor;
create trigger gestion_proveedor_updated_at
  before update on gestion.proveedor
  for each row execute function gestion.set_updated_at();

alter table gestion.proveedor enable row level security;
drop policy if exists gestion_proveedor_all on gestion.proveedor;
create policy gestion_proveedor_all on gestion.proveedor for all using (true) with check (true);

-- Cuentas financieras
create table if not exists gestion.cuenta_financiera (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null check (tipo in ('efectivo', 'banco', 'billetera', 'otro')),
  moneda_id uuid not null references gestion.moneda (id),
  alias text,
  activo boolean not null default true,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_cuenta_financiera_updated_at on gestion.cuenta_financiera;
create trigger gestion_cuenta_financiera_updated_at
  before update on gestion.cuenta_financiera
  for each row execute function gestion.set_updated_at();

alter table gestion.cuenta_financiera enable row level security;
drop policy if exists gestion_cuenta_financiera_all on gestion.cuenta_financiera;
create policy gestion_cuenta_financiera_all on gestion.cuenta_financiera for all using (true) with check (true);

-- Ubicaciones de inventario
create table if not exists gestion.ubicacion (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_ubicacion_updated_at on gestion.ubicacion;
create trigger gestion_ubicacion_updated_at
  before update on gestion.ubicacion
  for each row execute function gestion.set_updated_at();

alter table gestion.ubicacion enable row level security;
drop policy if exists gestion_ubicacion_all on gestion.ubicacion;
create policy gestion_ubicacion_all on gestion.ubicacion for all using (true) with check (true);

-- Seeds: categorías iniciales por tipo de operación
do $$
declare
  t_ingreso uuid;
  t_egreso uuid;
  t_interno uuid;
begin
  select id into t_ingreso from gestion.tipo_operacion where codigo = 'ingreso';
  select id into t_egreso from gestion.tipo_operacion where codigo = 'egreso';
  select id into t_interno from gestion.tipo_operacion where codigo = 'movimiento_interno';

  -- Ingresos
  insert into gestion.categoria (tipo_operacion_id, codigo, nombre, orden) values
    (t_ingreso, 'aportes_capital', 'Aportes de capital', 1),
    (t_ingreso, 'financiamiento_recibido', 'Financiamiento recibido', 2),
    (t_ingreso, 'otros_ingresos', 'Otros ingresos', 3)
  on conflict (tipo_operacion_id, codigo) do nothing;

  -- Egresos
  insert into gestion.categoria (tipo_operacion_id, codigo, nombre, orden) values
    (t_egreso, 'materia_prima', 'Materia prima', 1),
    (t_egreso, 'packaging', 'Packaging', 2),
    (t_egreso, 'produccion', 'Producción', 3),
    (t_egreso, 'logistica', 'Logística', 4),
    (t_egreso, 'administracion', 'Administración', 5),
    (t_egreso, 'comercializacion', 'Comercialización', 6),
    (t_egreso, 'equipamiento', 'Equipamiento', 7),
    (t_egreso, 'formacion', 'Formación', 8),
    (t_egreso, 'impuestos', 'Impuestos', 9),
    (t_egreso, 'financiamiento', 'Financiamiento', 10),
    (t_egreso, 'retiros', 'Retiros', 11)
  on conflict (tipo_operacion_id, codigo) do nothing;

  -- Movimientos internos
  insert into gestion.categoria (tipo_operacion_id, codigo, nombre, orden) values
    (t_interno, 'transferencias_cuentas', 'Transferencias entre cuentas', 1),
    (t_interno, 'ajustes_inventario', 'Ajustes de inventario', 2),
    (t_interno, 'traslados_stock', 'Traslados de stock', 3)
  on conflict (tipo_operacion_id, codigo) do nothing;
end $$;

-- Ubicación y cuenta por defecto (opcionales)
insert into gestion.ubicacion (nombre, descripcion)
select 'Depósito principal', 'Ubicación inicial de stock'
where not exists (select 1 from gestion.ubicacion where nombre = 'Depósito principal');

insert into gestion.cuenta_financiera (nombre, tipo, moneda_id)
select 'Caja pesos', 'efectivo', m.id
from gestion.moneda m
where m.codigo = 'ARS'
  and not exists (select 1 from gestion.cuenta_financiera where nombre = 'Caja pesos');

insert into gestion.meta (key, value)
values ('maestros', jsonb_build_object('version', 1, 'migration', '002'))
on conflict (key) do update set value = excluded.value;
