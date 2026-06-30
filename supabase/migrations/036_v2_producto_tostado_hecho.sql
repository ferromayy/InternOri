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
