import { buildCodigoTueste } from "./format";
import { grToKg, type TuesteDraft } from "./types";

function text(val: unknown) {
  return typeof val === "string" ? val.trim() : "";
}

function num(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(String(val).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export type TuesteInsertPayload = {
  codigo: string;
  egreso_id: string;
  lote_interno: string;
  fecha_tueste: string;
  perfil: string;
  kg_verde_entrada: number;
  kg_tostado_salida: number;
  detalle: string | null;
  temperatura_dia: number | null;
};

export function validateTuesteInput(
  body: unknown,
  loteInterno: string,
): { ok: true; data: TuesteInsertPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Datos inválidos" };
  const b = body as Record<string, unknown>;

  const egreso_id = text(b.egreso_id);
  const fecha_tueste = text(b.fecha_tueste);
  const perfil = text(b.perfil);
  const detalle = text(b.detalle);
  const temperaturaRaw = b.temperatura_dia;

  const kg_verde_tostado_gr = num(b.kg_verde_tostado_gr);
  const kg_despues_tostar_gr = num(b.kg_despues_tostar_gr);

  if (!egreso_id) return { ok: false, error: "Elegí el lote de café verde" };
  if (!fecha_tueste) return { ok: false, error: "Fecha de tueste obligatoria" };
  if (!perfil) return { ok: false, error: "Perfil de tueste obligatorio" };

  if (kg_verde_tostado_gr === null || kg_verde_tostado_gr <= 0) {
    return { ok: false, error: "Kg verde a tostar debe ser mayor a 0" };
  }
  if (kg_despues_tostar_gr === null || kg_despues_tostar_gr <= 0) {
    return { ok: false, error: "Kg después de tostar debe ser mayor a 0" };
  }
  if (kg_despues_tostar_gr > kg_verde_tostado_gr) {
    return { ok: false, error: "Kg después de tostar no puede ser mayor que el kg verde a tostar" };
  }

  let temperatura_dia: number | null = null;
  if (temperaturaRaw !== null && temperaturaRaw !== undefined && temperaturaRaw !== "") {
    const t = num(temperaturaRaw);
    if (t === null) return { ok: false, error: "Temperatura del día inválida" };
    temperatura_dia = t;
  }

  const kg_verde_entrada = grToKg(kg_verde_tostado_gr);
  const kg_tostado_salida = grToKg(kg_despues_tostar_gr);

  return {
    ok: true,
    data: {
      codigo: buildCodigoTueste(loteInterno),
      egreso_id,
      lote_interno: loteInterno,
      fecha_tueste,
      perfil,
      kg_verde_entrada,
      kg_tostado_salida,
      detalle: detalle || null,
      temperatura_dia,
    },
  };
}

export function draftToApiBody(draft: TuesteDraft) {
  return {
    egreso_id: draft.egreso_id,
    fecha_tueste: draft.fecha_tueste,
    perfil: draft.perfil,
    kg_verde_tostado_gr: draft.kg_verde_tostado_gr,
    kg_despues_tostar_gr: draft.kg_despues_tostar_gr,
    detalle: draft.detalle,
    temperatura_dia: draft.temperatura_dia,
  };
}
