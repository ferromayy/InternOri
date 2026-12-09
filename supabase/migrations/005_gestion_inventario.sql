-- =====================================================================
-- Orí Gestión — 005: inventario (lotes + movimientos)
-- =====================================================================
-- Requisito: 001–004 aplicadas
-- =====================================================================

create table if not exists gestion.lote (
  id uuid primary key default gen_random_uuid(),
  elemento_id uuid not null references gestion.elemento (id),
  codigo text,
  fecha_ingreso date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  proveedor_id uuid references gestion.proveedor (id),
  attrs jsonb not null default '{}'::jsonb,
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_lote_elemento_idx on gestion.lote (elemento_id);
create unique index if not exists gestion_lote_codigo_uidx
  on gestion.lote (codigo)
  where codigo is not null and codigo <> '';

drop trigger if exists gestion_lote_updated_at on gestion.lote;
create trigger gestion_lote_updated_at
  before update on gestion.lote
  for each row execute function gestion.set_updated_at();

alter table gestion.lote enable row level security;
drop policy if exists gestion_lote_all on gestion.lote;
create policy gestion_lote_all on gestion.lote for all using (true) with check (true);

create table if not exists gestion.movimiento_inventario (
  id uuid primary key default gen_random_uuid(),
  elemento_id uuid not null references gestion.elemento (id),
  ubicacion_id uuid not null references gestion.ubicacion (id),
  lote_id uuid references gestion.lote (id),
  tipo text not null
    check (tipo in ('entrada', 'salida', 'ajuste', 'merma', 'traslado', 'consumo', 'produccion')),
  -- cantidad siempre positiva; el signo lo da el tipo (entrada +, salida/merma/consumo -)
  cantidad numeric(18, 4) not null check (cantidad > 0),
  unidad_medida_id uuid references gestion.unidad_medida (id),
  operacion_id uuid references gestion.operacion (id),
  recepcion_id uuid references gestion.recepcion (id),
  recepcion_linea_id uuid references gestion.recepcion_linea (id),
  fecha date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists gestion_mov_inv_elemento_idx
  on gestion.movimiento_inventario (elemento_id, ubicacion_id);
create index if not exists gestion_mov_inv_fecha_idx
  on gestion.movimiento_inventario (fecha desc);
create index if not exists gestion_mov_inv_op_idx
  on gestion.movimiento_inventario (operacion_id);
create index if not exists gestion_mov_inv_recepcion_idx
  on gestion.movimiento_inventario (recepcion_id);

drop trigger if exists gestion_movimiento_inventario_updated_at on gestion.movimiento_inventario;
create trigger gestion_movimiento_inventario_updated_at
  before update on gestion.movimiento_inventario
  for each row execute function gestion.set_updated_at();

alter table gestion.movimiento_inventario enable row level security;
drop policy if exists gestion_movimiento_inventario_all on gestion.movimiento_inventario;
create policy gestion_movimiento_inventario_all on gestion.movimiento_inventario
  for all using (true) with check (true);

insert into gestion.meta (key, value)
values ('inventario', jsonb_build_object('version', 1, 'migration', '005'))
on conflict (key) do update set value = excluded.value;
