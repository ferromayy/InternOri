import type { MaterialLinea, ProductoServicioDraft, TipoProductoServicio } from "./types";

function text(val: unknown) {
  return typeof val === "string" ? val.trim() : "";
}

function num(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(String(val).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function parseMateriales(raw: unknown): { ok: true; data: MaterialLinea[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) return { ok: true, data: [] };

  const lines: MaterialLinea[] = [];
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const insumo_id = text(r.insumo_id);
    const material = text(r.material);
    const cantidad = text(r.cantidad);
    const unidad = text(r.unidad);
    const notas = text(r.notas);

    if (!material && !cantidad && !unidad && !notas && !insumo_id) continue;

    if (!material) {
      return { ok: false, error: `Línea ${i + 1} de materiales: elegí o creá el insumo` };
    }
    const qty = num(cantidad);
    if (qty === null || qty <= 0) {
      return { ok: false, error: `Línea ${i + 1} de materiales: cantidad inválida` };
    }
    if (!unidad) {
      return { ok: false, error: `Línea ${i + 1} de materiales: elegí la unidad` };
    }

    lines.push({
      localKey: text(r.localKey) || `legacy-${i}`,
      insumo_id,
      material,
      cantidad,
      unidad,
      notas,
    });
  }

  return { ok: true, data: lines };
}

export type ProductoServicioInsertPayload = {
  producto: {
    tipo: TipoProductoServicio;
    nombre: string;
    codigo: string | null;
    descripcion: string | null;
    unidad_medida: string;
    activo: boolean;
    notas: string | null;
  };
  materiales: {
    insumo_id: string | null;
    material: string;
    cantidad: number;
    unidad: string;
    orden: number;
    notas: string | null;
  }[];
};

export function validateProductoServicioInput(
  body: unknown,
): { ok: true; data: ProductoServicioInsertPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Datos inválidos" };
  const b = body as Record<string, unknown>;

  const tipo = text(b.tipo);
  if (tipo !== "producto" && tipo !== "servicio") {
    return { ok: false, error: "Elegí si es producto o servicio" };
  }

  const nombre = text(b.nombre);
  if (!nombre) return { ok: false, error: "El nombre es obligatorio" };

  const unidad_medida = text(b.unidad_medida);
  if (!unidad_medida) return { ok: false, error: "Elegí la unidad del producto o servicio" };

  const materialesParsed = parseMateriales(b.materiales);
  if (!materialesParsed.ok) return materialesParsed;

  const codigo = text(b.codigo);
  const descripcion = text(b.descripcion);
  const notas = text(b.notas);
  const activo = b.activo === undefined ? true : Boolean(b.activo);

  return {
    ok: true,
    data: {
      producto: {
        tipo: tipo as TipoProductoServicio,
        nombre,
        codigo: codigo || null,
        descripcion: descripcion || null,
        unidad_medida,
        activo,
        notas: notas || null,
      },
      materiales: materialesParsed.data.map((line, index) => ({
        insumo_id: line.insumo_id || null,
        material: line.material,
        cantidad: num(line.cantidad)!,
        unidad: line.unidad,
        orden: index,
        notas: line.notas || null,
      })),
    },
  };
}

export function draftToApiBody(draft: ProductoServicioDraft) {
  return {
    tipo: draft.tipo,
    nombre: draft.nombre,
    codigo: draft.codigo,
    descripcion: draft.descripcion,
    unidad_medida: draft.unidad_medida,
    activo: draft.activo,
    notas: draft.notas,
    materiales: draft.materiales.map(({ localKey: _localKey, ...line }) => line),
  };
}
