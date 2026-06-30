-- Fraccionado v2 → vínculo con producto del catálogo (Por comprar)

alter table public.v2_fraccionado
  add column if not exists producto_id uuid references public.v2_producto_servicio (id) on delete restrict;

create index if not exists v2_fraccionado_producto_idx
  on public.v2_fraccionado (producto_id);
