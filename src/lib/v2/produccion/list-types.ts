export type TuesteListItem = {
  id: string;
  codigo: string;
  egreso_id: string;
  lote_interno: string;
  fecha_tueste: string;
  perfil: string;
  kg_verde_entrada: number;
  kg_tostado_salida: number;
  kg_fraccionado_acumulado?: number;
  kg_tostado_actual?: number;
  merma_kg: number;
  notas: string | null;
  temperatura_dia: number | null;
  created_at: string;
  v2_tueste_alog?: { id: string; filename: string; created_at: string }[] | null;
  v2_egreso?: {
    v2_egreso_cafe_verde?: {
      variedad: string;
      origen: string;
      productor: string;
    } | null;
  } | null;
};
