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
