import { clasificarEgreso } from "./classify";
import { kilosAlmacenadosAGramosFormulario } from "./cafe-verde-units";
import type { EgresoListItem } from "./list-types";
import type { RegistroEgresoDraft } from "./types";

function str(val: unknown): string {
  if (val === null || val === undefined) return "";
  return String(val);
}

/** Reconstruye el draft del formulario a partir de un egreso guardado. */
export function egresoToDraft(item: {
  tipo_operacion: EgresoListItem["tipo_operacion"];
  descripcion: string;
  unidad_medida: string;
  cantidad: number;
  tipo_producto: string;
  detalle: Record<string, unknown> | null;
  v2_egreso_cafe_verde?: Record<string, unknown> | null;
}): RegistroEgresoDraft {
  const detalleBase = { ...(item.detalle ?? {}) };
  const cafe = item.v2_egreso_cafe_verde;

  const detalle: Record<string, unknown> = { ...detalleBase };

  if (cafe) {
    Object.assign(detalle, {
      lote_interno: str(cafe.lote_interno),
      origen: str(cafe.origen),
      region: str(cafe.region),
      productor: str(cafe.productor),
      finca: str(cafe.finca),
      variedad: str(cafe.variedad),
      proceso: str(cafe.proceso),
      cosecha: str(cafe.cosecha),
      altitud_msnm: str(cafe.altitud_msnm),
      humedad_pct: str(cafe.humedad_pct),
      actividad_agua: str(cafe.actividad_agua),
      densidad_g_l: str(cafe.densidad_g_l),
      puntaje_sca: str(cafe.puntaje_sca),
      kilos_recibidos: kilosAlmacenadosAGramosFormulario(
        Number(cafe.kilos_recibidos),
        item.cantidad,
        item.unidad_medida,
      ),
      importador: str(cafe.importador),
      numero_factura: str(cafe.numero_factura),
      certificados: Array.isArray(cafe.certificados) ? cafe.certificados : [],
      notas_calidad: str(cafe.notas_calidad),
      notas_trazabilidad: str(cafe.notas_trazabilidad),
      proveedor: str(detalleBase.proveedor ?? cafe.importador ?? ""),
      fecha_compra: str(detalleBase.fecha_compra),
    });
  }

  // Normalizar campos de detalle a string para los inputs
  for (const key of Object.keys(detalle)) {
    if (key === "certificados" || key === "es_packaging") continue;
    if (typeof detalle[key] === "number" || detalle[key] === null) {
      detalle[key] = str(detalle[key]);
    }
  }

  const general = {
    tipoOperacion: item.tipo_operacion,
    descripcion: item.descripcion,
    unidadMedida: item.unidad_medida,
    cantidad: String(item.cantidad),
    tipo_cambio_usd: str(detalle.tipo_cambio_usd),
    costo: str(detalle.costo) || "0",
    otros_costos: str(detalle.otros_costos) || "0",
    detalle_otros_costos: str(detalle.detalle_otros_costos),
  };

  return {
    general,
    clasificacion: clasificarEgreso(general),
    tipoProducto: item.tipo_producto,
    detalle,
  };
}
