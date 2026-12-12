-- =====================================================================
-- Orí Gestión — 008: café tostado opcional hasta completar el tueste
-- =====================================================================

alter table gestion.orden_produccion
  alter column elemento_tostado_id drop not null;

comment on column gestion.orden_produccion.elemento_tostado_id is
  'Opcional al crear la orden; obligatorio al completar el tueste.';
