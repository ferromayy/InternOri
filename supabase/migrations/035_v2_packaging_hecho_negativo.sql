-- Permitir cantidades negativas en packaging hecho (consumo por fraccionado sin stock)

alter table public.v2_producto_packaging_hecho
  drop constraint if exists v2_producto_packaging_hecho_cantidad_check;
