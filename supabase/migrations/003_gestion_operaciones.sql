-- =====================================================================
-- Orí Gestión — 003: registro universal (operacion / linea / efecto)
-- =====================================================================
-- Requisito: 001 + 002 aplicadas
-- =====================================================================

create table if not exists gestion.operacion (
  id uuid primary key default gen_random_uuid(),
  codigo text,
  tipo_operacion_id uuid not null references gestion.tipo_operacion (id),
  categoria_id uuid references gestion.categoria (id),
  subcategoria_id uuid references gestion.subcategoria (id),
  proveedor_id uuid references gestion.proveedor (id),
  moneda_id uuid not null references gestion.moneda (id),
  monto_total numeric(18, 4) not null default 0 check (monto_total >= 0),
  tipo_cambio numeric(18, 8),
  fecha_operacion date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  fecha_vencimiento date,
  fecha_efectiva date,
  estado text not null default 'borrador'
    check (estado in ('borrador', 'confirmada', 'anulada', 'pendiente_clasificacion')),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists gestion_operacion_codigo_uidx
  on gestion.operacion (codigo)
  where codigo is not null and codigo <> '';

create index if not exists gestion_operacion_fecha_idx
  on gestion.operacion (fecha_operacion desc);

create index if not exists gestion_operacion_estado_idx
  on gestion.operacion (estado);

create index if not exists gestion_operacion_tipo_idx
  on gestion.operacion (tipo_operacion_id);

drop trigger if exists gestion_operacion_updated_at on gestion.operacion;
create trigger gestion_operacion_updated_at
  before update on gestion.operacion
  for each row execute function gestion.set_updated_at();

alter table gestion.operacion enable row level security;
drop policy if exists gestion_operacion_all on gestion.operacion;
create policy gestion_operacion_all on gestion.operacion for all using (true) with check (true);

-- Líneas de la operación
create table if not exists gestion.operacion_linea (
  id uuid primary key default gen_random_uuid(),
  operacion_id uuid not null references gestion.operacion (id) on delete cascade,
  elemento_id uuid references gestion.elemento (id),
  descripcion text,
  cantidad numeric(18, 4) not null default 1 check (cantidad <> 0),
  unidad_medida_id uuid references gestion.unidad_medida (id),
  precio_unitario numeric(18, 4) not null default 0,
  monto_linea numeric(18, 4) not null default 0,
  orden int not null default 0,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_operacion_linea_op_idx
  on gestion.operacion_linea (operacion_id);

drop trigger if exists gestion_operacion_linea_updated_at on gestion.operacion_linea;
create trigger gestion_operacion_linea_updated_at
  before update on gestion.operacion_linea
  for each row execute function gestion.set_updated_at();

alter table gestion.operacion_linea enable row level security;
drop policy if exists gestion_operacion_linea_all on gestion.operacion_linea;
create policy gestion_operacion_linea_all on gestion.operacion_linea for all using (true) with check (true);

-- Efectos / impacto en módulos (idempotencia; se llena desde Fase 5+)
create table if not exists gestion.operacion_efecto (
  id uuid primary key default gen_random_uuid(),
  operacion_id uuid not null references gestion.operacion (id) on delete cascade,
  modulo text not null,
  -- ej: finanzas, inventario, compras, capital
  accion text not null default 'aplicar',
  referencia_tipo text,
  referencia_id uuid,
  detalle jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists gestion_operacion_efecto_op_idx
  on gestion.operacion_efecto (operacion_id);

create unique index if not exists gestion_operacion_efecto_uidx
  on gestion.operacion_efecto (
    operacion_id,
    modulo,
    accion,
    (coalesce(referencia_tipo, '')),
    (coalesce(referencia_id::text, ''))
  );

alter table gestion.operacion_efecto enable row level security;
drop policy if exists gestion_operacion_efecto_all on gestion.operacion_efecto;
create policy gestion_operacion_efecto_all on gestion.operacion_efecto for all using (true) with check (true);

insert into gestion.meta (key, value)
values ('operaciones', jsonb_build_object('version', 1, 'migration', '003'))
on conflict (key) do update set value = excluded.value;
