-- =====================================================================
-- Orí Gestión — 007: capital + activos (bienes de uso)
-- =====================================================================
-- Requisito: 001–006 aplicadas
-- =====================================================================

-- Bienes de uso (tostadora, molino, etc.)
create table if not exists gestion.activo (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  codigo text,
  tipo text not null default 'equipo'
    check (tipo in ('equipo', 'mobiliario', 'vehiculo', 'inmueble', 'otro')),
  descripcion text,
  fecha_adquisicion date,
  valor_adquisicion numeric(18, 4),
  moneda_id uuid references gestion.moneda (id),
  proveedor_id uuid references gestion.proveedor (id),
  ubicacion_texto text,
  estado text not null default 'en_uso'
    check (estado in ('en_uso', 'en_reparacion', 'baja')),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists gestion_activo_codigo_uidx
  on gestion.activo (codigo)
  where codigo is not null and codigo <> '';

create index if not exists gestion_activo_nombre_idx on gestion.activo (lower(nombre));

drop trigger if exists gestion_activo_updated_at on gestion.activo;
create trigger gestion_activo_updated_at
  before update on gestion.activo
  for each row execute function gestion.set_updated_at();

alter table gestion.activo enable row level security;
drop policy if exists gestion_activo_all on gestion.activo;
create policy gestion_activo_all on gestion.activo for all using (true) with check (true);

-- Movimientos de capital (aportes, retiros, préstamos)
create table if not exists gestion.movimiento_capital (
  id uuid primary key default gen_random_uuid(),
  tipo text not null
    check (tipo in (
      'aporte',
      'retiro',
      'prestamo_recibido',
      'prestamo_otorgado',
      'devolucion_prestamo'
    )),
  monto numeric(18, 4) not null check (monto > 0),
  moneda_id uuid not null references gestion.moneda (id),
  cuenta_financiera_id uuid references gestion.cuenta_financiera (id),
  operacion_id uuid references gestion.operacion (id),
  movimiento_caja_id uuid references gestion.movimiento_caja (id),
  fecha date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  contraparte text,
  -- persona/socio/banco involucrado
  estado text not null default 'borrador'
    check (estado in ('borrador', 'confirmado', 'anulado')),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_mov_capital_fecha_idx
  on gestion.movimiento_capital (fecha desc);
create index if not exists gestion_mov_capital_tipo_idx
  on gestion.movimiento_capital (tipo);

drop trigger if exists gestion_movimiento_capital_updated_at on gestion.movimiento_capital;
create trigger gestion_movimiento_capital_updated_at
  before update on gestion.movimiento_capital
  for each row execute function gestion.set_updated_at();

alter table gestion.movimiento_capital enable row level security;
drop policy if exists gestion_movimiento_capital_all on gestion.movimiento_capital;
create policy gestion_movimiento_capital_all on gestion.movimiento_capital
  for all using (true) with check (true);

insert into gestion.meta (key, value)
values ('capital_activos', jsonb_build_object('version', 1, 'migration', '007'))
on conflict (key) do update set value = excluded.value;
