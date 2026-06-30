import { TIPOS_PRODUCTO_BASE } from "@/lib/v2/registro-egresos/catalogos";
import type { InsumoMateriaPrimaItem } from "./types";

export function sugeridosInsumoMateriaPrima(): InsumoMateriaPrimaItem[] {
  return TIPOS_PRODUCTO_BASE.insumo_productivo.map((nombre) => ({
    id: null,
    nombre,
    unidad_default: null,
    origen: "sugerido" as const,
  }));
}

function text(val: unknown) {
  return typeof val === "string" ? val.trim() : "";
}

/** Nombres de insumo extraídos de un egreso de materia prima. */
export function nombresInsumoDesdeEgreso(row: {
  tipo_producto?: unknown;
  descripcion?: unknown;
  detalle?: unknown;
}): string[] {
  const names: string[] = [];
  const push = (val: unknown) => {
    const n = text(val);
    if (n) names.push(n);
  };

  push(row.tipo_producto);
  push(row.descripcion);

  if (row.detalle && typeof row.detalle === "object" && !Array.isArray(row.detalle)) {
    const d = row.detalle as Record<string, unknown>;
    push(d.formato_packaging);
    push(d.sku);
    push(d.material);
  }

  return names;
}

export function insumosDesdeEgresos(
  rows: Array<{
    tipo_producto?: unknown;
    descripcion?: unknown;
    detalle?: unknown;
  }>,
): InsumoMateriaPrimaItem[] {
  const seen = new Set<string>();
  const items: InsumoMateriaPrimaItem[] = [];

  for (const row of rows) {
    for (const nombre of nombresInsumoDesdeEgreso(row)) {
      const key = nombre.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: null,
        nombre,
        unidad_default: null,
        origen: "egreso",
      });
    }
  }

  return items;
}
