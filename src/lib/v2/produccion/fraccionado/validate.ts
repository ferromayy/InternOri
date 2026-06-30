import { buildCodigoFraccionado } from "./format";
import { grToKg } from "../types";
import type { FraccionadoDraft } from "./types";

function text(val: unknown) {
  return typeof val === "string" ? val.trim() : "";
}

function num(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(String(val).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function int(val: unknown): number | null {
  const n = num(val);
  if (n === null || !Number.isInteger(n)) return null;
  return n;
}

export type FraccionadoInsertPayload = {
  codigo: string;
  tueste_id: string;
  producto_id: string;
  lote_interno: string;
  perfil: string;
  fecha_fraccionado: string;
  formato: string;
  peso_unidad_gr: number;
  cantidad_unidades: number;
  kg_tostado_usado: number;
  notas: string | null;
};

export function validateFraccionadoInput(
  body: unknown,
  meta: { lote_interno: string; perfil: string },
): { ok: true; data: FraccionadoInsertPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Datos inválidos" };
  const b = body as Record<string, unknown>;

  const tueste_id = text(b.tueste_id);
  const producto_id = text(b.producto_id);
  const fecha_fraccionado = text(b.fecha_fraccionado);
  const formato = text(b.formato);
  const peso_unidad_gr = num(b.peso_unidad_gr);
  const cantidad_unidades = int(b.cantidad_unidades);
  const kg_tostado_usado_gr = num(b.kg_tostado_usado_gr);
  const detalle = text(b.detalle);

  if (!tueste_id) return { ok: false, error: "Elegí el tueste de origen" };
  if (!producto_id) return { ok: false, error: "Elegí el producto a fraccionar" };
  if (!fecha_fraccionado) return { ok: false, error: "Fecha de fraccionado obligatoria" };
  if (!formato) return { ok: false, error: "Formato / presentación obligatorio" };
  if (peso_unidad_gr === null || peso_unidad_gr <= 0) {
    return { ok: false, error: "Peso por unidad inválido" };
  }
  if (cantidad_unidades === null || cantidad_unidades <= 0) {
    return { ok: false, error: "Cantidad de unidades inválida" };
  }
  if (kg_tostado_usado_gr === null || kg_tostado_usado_gr <= 0) {
    return { ok: false, error: "Kg tostado usado inválido" };
  }

  const teoricoGr = peso_unidad_gr * cantidad_unidades;
  if (kg_tostado_usado_gr < teoricoGr * 0.5) {
    return {
      ok: false,
      error: "El tostado usado es muy bajo respecto al peso × unidades",
    };
  }

  return {
    ok: true,
    data: {
      codigo: buildCodigoFraccionado(meta.lote_interno),
      tueste_id,
      producto_id,
      lote_interno: meta.lote_interno,
      perfil: meta.perfil,
      fecha_fraccionado,
      formato,
      peso_unidad_gr,
      cantidad_unidades,
      kg_tostado_usado: grToKg(kg_tostado_usado_gr),
      notas: detalle || null,
    },
  };
}

export function draftToApiBody(draft: FraccionadoDraft) {
  return {
    tueste_id: draft.tueste_id,
    producto_id: draft.producto_id,
    fecha_fraccionado: draft.fecha_fraccionado,
    formato: draft.formato,
    peso_unidad_gr: draft.peso_unidad_gr,
    cantidad_unidades: draft.cantidad_unidades,
    kg_tostado_usado_gr: draft.kg_tostado_usado_gr,
    detalle: draft.detalle,
  };
}

export function calcKgTostadoUsadoGr(pesoUnidadGr: string, cantidadUnidades: string) {
  const peso = num(pesoUnidadGr);
  const qty = int(cantidadUnidades);
  if (peso === null || qty === null || peso <= 0 || qty <= 0) return "";
  return String(peso * qty);
}
