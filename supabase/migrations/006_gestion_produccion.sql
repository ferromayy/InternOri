-- =====================================================================
-- Orí Gestión — 006: producción / tueste
-- =====================================================================
-- Requisito: 001–005 aplicadas
-- =====================================================================

alter table gestion.movimiento_inventario
  add column if not exists orden_produccion_id uuid;

create table if not exists gestion.orden_produccion (
  id uuid primary key default gen_random_uuid(),
  codigo text,
  -- Café verde que se consume
  elemento_verde_id uuid not null references gestion.elemento (id),
  -- Café tostado que se produce
  elemento_tostado_id uuid not null references gestion.elemento (id),
  unidad_medida_id uuid references gestion.unidad_medida (id),
  ubicacion_id uuid not null references gestion.ubicacion (id),
  -- Pesos: vos cargás verde al crear y tostado al completar
  cantidad_verde numeric(18, 4) not null check (cantidad_verde > 0),
  cantidad_tostada numeric(18, 4) check (cantidad_tostada is null or cantidad_tostada > 0),
  -- Calculados al completar (se guardan para histórico)
  merma_kg numeric(18, 4),
  merma_pct numeric(8, 4),
  rendimiento_pct numeric(8, 4),
  fecha date not null default (timezone('America/Argentina/Buenos_Aires', now()))::date,
  fecha_tueste date,
  estado text not null default 'borrador'
    check (estado in ('borrador', 'en_proceso', 'completada', 'anulada')),
  operacion_id uuid references gestion.operacion (id),
  notas text,
  created_by text,
  anulado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists gestion_orden_produccion_codigo_uidx
  on gestion.orden_produccion (codigo)
  where codigo is not null and codigo <> '';

create index if not exists gestion_orden_produccion_fecha_idx
  on gestion.orden_produccion (fecha desc);
create index if not exists gestion_orden_produccion_estado_idx
  on gestion.orden_produccion (estado);

drop trigger if exists gestion_orden_produccion_updated_at on gestion.orden_produccion;
create trigger gestion_orden_produccion_updated_at
  before update on gestion.orden_produccion
  for each row execute function gestion.set_updated_at();

alter table gestion.orden_produccion enable row level security;
drop policy if exists gestion_orden_produccion_all on gestion.orden_produccion;
create policy gestion_orden_produccion_all on gestion.orden_produccion
  for all using (true) with check (true);

-- FK diferida (tabla ya existía)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'movimiento_inventario_orden_produccion_id_fkey'
  ) then
    alter table gestion.movimiento_inventario
      add constraint movimiento_inventario_orden_produccion_id_fkey
      foreign key (orden_produccion_id) references gestion.orden_produccion (id);
  end if;
end $$;

create index if not exists gestion_mov_inv_oprod_idx
  on gestion.movimiento_inventario (orden_produccion_id);

insert into gestion.meta (key, value)
values ('produccion', jsonb_build_object('version', 1, 'migration', '006'))
on conflict (key) do update set value = excluded.value;
