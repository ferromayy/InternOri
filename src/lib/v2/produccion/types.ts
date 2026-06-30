export const MAX_TUESTE_ALOG_FILES = 14;

export type TuesteDraft = {
  egreso_id: string;
  fecha_tueste: string;
  perfil: string;
  kg_verde_tostado_gr: string;
  kg_despues_tostar_gr: string;
  detalle: string;
  temperatura_dia: string;
};

export const EMPTY_TUESTE: TuesteDraft = {
  egreso_id: "",
  fecha_tueste: "",
  perfil: "",
  kg_verde_tostado_gr: "",
  kg_despues_tostar_gr: "",
  detalle: "",
  temperatura_dia: "",
};

export type LoteVerdeDisponible = {
  egreso_id: string;
  lote_interno: string;
  variedad: string;
  origen: string;
  productor: string;
  kilos_recibidos: number;
  kg_tostado_acumulado: number;
  kg_disponible: number;
  descripcion: string;
};

/** Convierte gramos del formulario a kilos en base de datos. */
export function grToKg(gr: number) {
  return gr / 1000;
}

export function kgToGr(kg: number) {
  return kg * 1000;
}
