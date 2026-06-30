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
