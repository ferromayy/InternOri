export type FraccionadoListItem = {
  id: string;
  codigo: string;
  tueste_id: string;
  producto_id: string | null;
  lote_interno: string;
  perfil: string;
  fecha_fraccionado: string;
  formato: string;
  peso_unidad_gr: number;
  cantidad_unidades: number;
  kg_tostado_usado: number;
  notas: string | null;
  created_at: string;
  v2_tueste?: {
    codigo: string;
    fecha_tueste: string;
  } | null;
  v2_producto_servicio?: {
    nombre: string;
    codigo: string | null;
    unidad_medida: string;
  } | null;
};
