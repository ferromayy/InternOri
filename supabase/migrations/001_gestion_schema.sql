-- =====================================================================
-- Orí Gestión — 001: schema gestion + utilidades + seeds mínimos
-- =====================================================================
-- Pegá en Supabase → SQL Editor → Run
-- Después: Settings → API → Exposed schemas → agregar "gestion" → Save
-- =====================================================================

create schema if not exists gestion;

-- Acceso para el rol que usa la app (anon / publishable key)
grant usage on schema gestion to anon, authenticated, service_role;
grant all on all tables in schema gestion to anon, authenticated, service_role;
grant all on all sequences in schema gestion to anon, authenticated, service_role;
grant all on all routines in schema gestion to anon, authenticated, service_role;

alter default privileges in schema gestion
  grant all on tables to anon, authenticated, service_role;
alter default privileges in schema gestion
  grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema gestion
  grant all on routines to anon, authenticated, service_role;

-- Trigger updated_at (idempotente)
create or replace function gestion.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Meta del módulo (health / versión)
create table if not exists gestion.meta (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_meta_updated_at on gestion.meta;
create trigger gestion_meta_updated_at
  before update on gestion.meta
  for each row execute function gestion.set_updated_at();

alter table gestion.meta enable row level security;

drop policy if exists gestion_meta_all on gestion.meta;
create policy gestion_meta_all on gestion.meta
  for all using (true) with check (true);

insert into gestion.meta (key, value)
values (
  'module',
  jsonb_build_object('name', 'ori-gestion', 'version', 1, 'schema', 'gestion')
)
on conflict (key) do update set value = excluded.value;

-- Monedas
create table if not exists gestion.moneda (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  simbolo text not null default '$',
  decimales int not null default 2 check (decimales >= 0 and decimales <= 6),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_moneda_updated_at on gestion.moneda;
create trigger gestion_moneda_updated_at
  before update on gestion.moneda
  for each row execute function gestion.set_updated_at();

alter table gestion.moneda enable row level security;
drop policy if exists gestion_moneda_all on gestion.moneda;
create policy gestion_moneda_all on gestion.moneda for all using (true) with check (true);

insert into gestion.moneda (codigo, nombre, simbolo, decimales) values
  ('ARS', 'Peso argentino', '$', 2),
  ('USD', 'Dólar estadounidense', 'US$', 2)
on conflict (codigo) do nothing;

-- Unidades de medida (factor_a_base: cuántas unidades base = 1 de esta)
-- Convención: para masa, base = gramo (g)
create table if not exists gestion.unidad_medida (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  magnitud text not null check (magnitud in ('masa', 'conteo', 'volumen', 'tiempo', 'otro')),
  factor_a_base numeric(18, 8) not null default 1 check (factor_a_base > 0),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_unidad_medida_updated_at on gestion.unidad_medida;
create trigger gestion_unidad_medida_updated_at
  before update on gestion.unidad_medida
  for each row execute function gestion.set_updated_at();

alter table gestion.unidad_medida enable row level security;
drop policy if exists gestion_unidad_medida_all on gestion.unidad_medida;
create policy gestion_unidad_medida_all on gestion.unidad_medida for all using (true) with check (true);

insert into gestion.unidad_medida (codigo, nombre, magnitud, factor_a_base) values
  ('g', 'Gramo', 'masa', 1),
  ('kg', 'Kilogramo', 'masa', 1000),
  ('unidad', 'Unidad', 'conteo', 1),
  ('caja', 'Caja', 'conteo', 1),
  ('litro', 'Litro', 'volumen', 1),
  ('ml', 'Mililitro', 'volumen', 0.001)
on conflict (codigo) do nothing;

-- Tipos de operación (nivel 1 del registro universal)
create table if not exists gestion.tipo_operacion (
  id uuid primary key default gen_random_uuid(),
  codigo text not null unique,
  nombre text not null,
  descripcion text,
  activo boolean not null default true,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists gestion_tipo_operacion_updated_at on gestion.tipo_operacion;
create trigger gestion_tipo_operacion_updated_at
  before update on gestion.tipo_operacion
  for each row execute function gestion.set_updated_at();

alter table gestion.tipo_operacion enable row level security;
drop policy if exists gestion_tipo_operacion_all on gestion.tipo_operacion;
create policy gestion_tipo_operacion_all on gestion.tipo_operacion for all using (true) with check (true);

insert into gestion.tipo_operacion (codigo, nombre, descripcion, orden) values
  ('ingreso', 'Ingresos', 'Entradas de dinero o recursos al negocio', 1),
  ('egreso', 'Egresos', 'Salidas de dinero o recursos del negocio', 2),
  ('movimiento_interno', 'Movimientos internos', 'Transferencias, ajustes y traslados (no son ingreso ni egreso)', 3)
on conflict (codigo) do nothing;

-- Audit log mínimo
create table if not exists gestion.audit_log (
  id uuid primary key default gen_random_uuid(),
  entidad text not null,
  entidad_id uuid,
  accion text not null,
  actor text,
  detalle jsonb,
  created_at timestamptz not null default now()
);

alter table gestion.audit_log enable row level security;
drop policy if exists gestion_audit_log_all on gestion.audit_log;
create policy gestion_audit_log_all on gestion.audit_log for all using (true) with check (true);

comment on schema gestion is 'Orí Gestión ERP — schema de negocio';
