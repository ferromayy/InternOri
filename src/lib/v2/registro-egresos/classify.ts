import {
  OPERACION_A_FORMULARIO,
  TIPOS_OPERACION,
  TIPOS_PRODUCTO_POR_OPERACION,
} from "./catalogos";
import type { Clasificacion, EtapaGeneral, FormularioEspecializado, TipoOperacion } from "./types";

export function etapaGeneralCompleta(general: EtapaGeneral) {
  if (!general.tipoOperacion || !general.descripcion.trim()) return false;
  if (!general.unidadMedida) return false;
  const qty = Number(general.cantidad.replace(",", "."));
  return Number.isFinite(qty) && qty > 0;
}

export function formularioPorOperacion(tipoOperacion: TipoOperacion): FormularioEspecializado {
  return OPERACION_A_FORMULARIO[tipoOperacion];
}

export function clasificarEgreso(general: EtapaGeneral): Clasificacion | null {
  if (!general.tipoOperacion) return null;

  const op = general.tipoOperacion as TipoOperacion;
  const formulario = formularioPorOperacion(op);
  const operacionLabel = TIPOS_OPERACION.find((t) => t.value === op)?.label ?? op;

  return {
    formulario,
    operacionLabel,
    tiposProductoSugeridos: TIPOS_PRODUCTO_POR_OPERACION[op],
  };
}
