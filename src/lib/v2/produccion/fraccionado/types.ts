export type FraccionadoDraft = {
  tueste_id: string;
  producto_id: string;
  fecha_fraccionado: string;
  formato: string;
  peso_unidad_gr: string;
  cantidad_unidades: string;
  kg_tostado_usado_gr: string;
  detalle: string;
};

export const EMPTY_FRACCIONADO: FraccionadoDraft = {
  tueste_id: "",
  producto_id: "",
  fecha_fraccionado: "",
  formato: "",
  peso_unidad_gr: "",
  cantidad_unidades: "",
  kg_tostado_usado_gr: "",
  detalle: "",
};

export type ProductoFraccionOption = {
  id: string;
  nombre: string;
  codigo: string | null;
  unidad_medida: string;
};

export type TuesteDisponibleFraccion = {
  tueste_id: string;
  codigo: string;
  lote_interno: string;
  perfil: string;
  fecha_tueste: string;
  kg_tostado_salida: number;
  kg_fraccionado_acumulado: number;
  kg_disponible: number;
};
