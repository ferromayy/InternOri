-- =====================================================================
-- Orí Gestión — 004: finanzas + compras (Fase 5)
-- =====================================================================
-- Requisito: 001–003 aplicadas
-- =====================================================================

-- Cuenta opcional en la operación (caja/banco al confirmar)
alter table gestion.operacion
  add column if not exists cuenta_financiera_id uuid references gestion.cuenta_financiera (id);

create index if not exists gestion_operacion_cuenta_idx
  on gestion.operacion (cuenta_financiera_id);

-- —— Finanzas ————————————————————————————————————————————————

create table if not exists gestion.movimiento_caja (
  id uuid primary key default gen_random_uuid(),
  cuenta_financiera_id uuid not null references gestion.cuenta_financiera (id),
  operacion_id uuid references gestion.operacion (id),
  tipo text not null check (tipo in ('entrada', 'salida', 'transferencia')),
  monto numeric(18, 4) not null check (monto > 0),
  moneda_id uuid not null references gestion.moneda (id),
  fecha date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  descripcion text,
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_movimiento_caja_cuenta_idx
  on gestion.movimiento_caja (cuenta_financiera_id, fecha desc);
create index if not exists gestion_movimiento_caja_op_idx
  on gestion.movimiento_caja (operacion_id);

drop trigger if exists gestion_movimiento_caja_updated_at on gestion.movimiento_caja;
create trigger gestion_movimiento_caja_updated_at
  before update on gestion.movimiento_caja
  for each row execute function gestion.set_updated_at();

alter table gestion.movimiento_caja enable row level security;
drop policy if exists gestion_movimiento_caja_all on gestion.movimiento_caja;
create policy gestion_movimiento_caja_all on gestion.movimiento_caja for all using (true) with check (true);

-- Obligaciones (CxP / CxC)
create table if not exists gestion.obligacion (
  id uuid primary key default gen_random_uuid(),
  operacion_id uuid references gestion.operacion (id),
  tipo text not null check (tipo in ('por_pagar', 'por_cobrar')),
  proveedor_id uuid references gestion.proveedor (id),
  moneda_id uuid not null references gestion.moneda (id),
  monto_original numeric(18, 4) not null check (monto_original >= 0),
  monto_pendiente numeric(18, 4) not null check (monto_pendiente >= 0),
  fecha_emision date not null,
  fecha_vencimiento date,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'parcial', 'cancelada', 'anulada')),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_obligacion_estado_idx on gestion.obligacion (estado);
create index if not exists gestion_obligacion_op_idx on gestion.obligacion (operacion_id);

drop trigger if exists gestion_obligacion_updated_at on gestion.obligacion;
create trigger gestion_obligacion_updated_at
  before update on gestion.obligacion
  for each row execute function gestion.set_updated_at();

alter table gestion.obligacion enable row level security;
drop policy if exists gestion_obligacion_all on gestion.obligacion;
create policy gestion_obligacion_all on gestion.obligacion for all using (true) with check (true);

-- Pagos / cobros
create table if not exists gestion.pago (
  id uuid primary key default gen_random_uuid(),
  cuenta_financiera_id uuid not null references gestion.cuenta_financiera (id),
  movimiento_caja_id uuid references gestion.movimiento_caja (id),
  operacion_id uuid references gestion.operacion (id),
  tipo text not null check (tipo in ('pago', 'cobro')),
  monto numeric(18, 4) not null check (monto > 0),
  moneda_id uuid not null references gestion.moneda (id),
  fecha date not null,
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_pago_op_idx on gestion.pago (operacion_id);

drop trigger if exists gestion_pago_updated_at on gestion.pago;
create trigger gestion_pago_updated_at
  before update on gestion.pago
  for each row execute function gestion.set_updated_at();

alter table gestion.pago enable row level security;
drop policy if exists gestion_pago_all on gestion.pago;
create policy gestion_pago_all on gestion.pago for all using (true) with check (true);

create table if not exists gestion.pago_aplicacion (
  id uuid primary key default gen_random_uuid(),
  pago_id uuid not null references gestion.pago (id) on delete cascade,
  obligacion_id uuid not null references gestion.obligacion (id),
  monto numeric(18, 4) not null check (monto > 0),
  created_at timestamptz not null default now()
);

create index if not exists gestion_pago_aplicacion_pago_idx on gestion.pago_aplicacion (pago_id);
create index if not exists gestion_pago_aplicacion_obl_idx on gestion.pago_aplicacion (obligacion_id);

alter table gestion.pago_aplicacion enable row level security;
drop policy if exists gestion_pago_aplicacion_all on gestion.pago_aplicacion;
create policy gestion_pago_aplicacion_all on gestion.pago_aplicacion for all using (true) with check (true);

-- —— Compras ————————————————————————————————————————————————

create table if not exists gestion.compra (
  id uuid primary key default gen_random_uuid(),
  operacion_id uuid references gestion.operacion (id),
  proveedor_id uuid references gestion.proveedor (id),
  moneda_id uuid not null references gestion.moneda (id),
  fecha date not null,
  total numeric(18, 4) not null default 0 check (total >= 0),
  estado text not null default 'borrador'
    check (estado in ('borrador', 'confirmada', 'parcialmente_recibida', 'recibida', 'anulada')),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_compra_op_idx on gestion.compra (operacion_id);
create index if not exists gestion_compra_fecha_idx on gestion.compra (fecha desc);

drop trigger if exists gestion_compra_updated_at on gestion.compra;
create trigger gestion_compra_updated_at
  before update on gestion.compra
  for each row execute function gestion.set_updated_at();

alter table gestion.compra enable row level security;
drop policy if exists gestion_compra_all on gestion.compra;
create policy gestion_compra_all on gestion.compra for all using (true) with check (true);

create table if not exists gestion.compra_linea (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null references gestion.compra (id) on delete cascade,
  operacion_linea_id uuid references gestion.operacion_linea (id),
  elemento_id uuid references gestion.elemento (id),
  descripcion text,
  cantidad numeric(18, 4) not null check (cantidad <> 0),
  unidad_medida_id uuid references gestion.unidad_medida (id),
  precio_unitario numeric(18, 4) not null default 0,
  monto_linea numeric(18, 4) not null default 0,
  orden int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_compra_linea_compra_idx on gestion.compra_linea (compra_id);

drop trigger if exists gestion_compra_linea_updated_at on gestion.compra_linea;
create trigger gestion_compra_linea_updated_at
  before update on gestion.compra_linea
  for each row execute function gestion.set_updated_at();

alter table gestion.compra_linea enable row level security;
drop policy if exists gestion_compra_linea_all on gestion.compra_linea;
create policy gestion_compra_linea_all on gestion.compra_linea for all using (true) with check (true);

-- Recepción física (stock real llega en Fase 6 vía movimiento_inventario)
create table if not exists gestion.recepcion (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null references gestion.compra (id) on delete cascade,
  operacion_id uuid references gestion.operacion (id),
  ubicacion_id uuid references gestion.ubicacion (id),
  fecha date not null,
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_recepcion_compra_idx on gestion.recepcion (compra_id);

drop trigger if exists gestion_recepcion_updated_at on gestion.recepcion;
create trigger gestion_recepcion_updated_at
  before update on gestion.recepcion
  for each row execute function gestion.set_updated_at();

alter table gestion.recepcion enable row level security;
drop policy if exists gestion_recepcion_all on gestion.recepcion;
create policy gestion_recepcion_all on gestion.recepcion for all using (true) with check (true);

create table if not exists gestion.recepcion_linea (
  id uuid primary key default gen_random_uuid(),
  recepcion_id uuid not null references gestion.recepcion (id) on delete cascade,
  compra_linea_id uuid references gestion.compra_linea (id),
  elemento_id uuid references gestion.elemento (id),
  cantidad numeric(18, 4) not null check (cantidad <> 0),
  unidad_medida_id uuid references gestion.unidad_medida (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_recepcion_linea_rec_idx on gestion.recepcion_linea (recepcion_id);

drop trigger if exists gestion_recepcion_linea_updated_at on gestion.recepcion_linea;
create trigger gestion_recepcion_linea_updated_at
  before update on gestion.recepcion_linea
  for each row execute function gestion.set_updated_at();

alter table gestion.recepcion_linea enable row level security;
drop policy if exists gestion_recepcion_linea_all on gestion.recepcion_linea;
create policy gestion_recepcion_linea_all on gestion.recepcion_linea for all using (true) with check (true);

insert into gestion.meta (key, value)
values ('finanzas_compras', jsonb_build_object('version', 1, 'migration', '004'))
on conflict (key) do update set value = excluded.value;
