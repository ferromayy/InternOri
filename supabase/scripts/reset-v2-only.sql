-- Vacía SOLO datos del módulo v2. No toca inventario ni otras tablas.

truncate table public.v2_producto_packaging_salida restart identity cascade;
truncate table public.v2_fraccionado restart identity cascade;
truncate table public.v2_tueste_alog restart identity cascade;
truncate table public.v2_tueste restart identity cascade;
truncate table public.v2_egreso_cafe_verde cascade;
truncate table public.v2_producto_packaging_hecho restart identity cascade;
truncate table public.v2_producto_material restart identity cascade;
truncate table public.v2_producto_servicio restart identity cascade;
truncate table public.v2_insumo_materia_prima restart identity cascade;
truncate table public.v2_egreso restart identity cascade;
truncate table public.v2_tipo_producto restart identity cascade;
truncate table public.v2_area_negocio restart identity cascade;
truncate table public.v2_formato_packaging restart identity cascade;

insert into public.v2_meta (key, value)
values ('module', '{"name":"v2","version":1}'::jsonb)
on conflict (key) do nothing;
