-- =====================================================================
-- Orí Gestión — Eliminar tablas legacy del inventario viejo
-- =====================================================================
-- Proyecto: poznegkitpsokrsdgxvj
-- Pegá TODO en Supabase → SQL Editor → Run
--
-- Estas tablas están vacías y la app actual (esqueleto) no las usa.
-- CASCADE borara también FKs/vistas/policies ligadas a ellas.
-- =====================================================================

-- 1) Ver qué hay antes (opcional; solo lectura)
-- select table_name
-- from information_schema.tables
-- where table_schema = 'public'
--   and table_type = 'BASE TABLE'
-- order by 1;

drop table if exists public.producto_terminado_produccion_consumo cascade;
drop table if exists public.producto_terminado_venta cascade;
drop table if exists public.packaging_componente_ingreso cascade;
drop table if exists public.packaging_requisito cascade;
drop table if exists public.packaging_componente cascade;
drop table if exists public.cafe_tostado cascade;
drop table if exists public.cafe_verde cascade;
drop table if exists public.health_check cascade;

-- 2) Ver qué quedó en public (opcional)
-- select table_name
-- from information_schema.tables
-- where table_schema = 'public'
--   and table_type = 'BASE TABLE'
-- order by 1;
