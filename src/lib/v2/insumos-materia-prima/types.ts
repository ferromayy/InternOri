export type InsumoMateriaPrimaItem = {
  id: string | null;
  nombre: string;
  unidad_default: string | null;
  origen: "catalogo" | "egreso" | "sugerido" | "local";
};

export function insumoSelectValue(item: Pick<InsumoMateriaPrimaItem, "id" | "nombre">) {
  return item.id ?? `n:${item.nombre}`;
}

export function parseInsumoSelectValue(value: string): { id: string | null; nombre: string } {
  if (value.startsWith("n:")) {
    return { id: null, nombre: value.slice(2) };
  }
  return { id: value, nombre: "" };
}

export function mergeInsumoItems(
  lists: InsumoMateriaPrimaItem[][],
): InsumoMateriaPrimaItem[] {
  const byKey = new Map<string, InsumoMateriaPrimaItem>();

  for (const list of lists) {
    for (const item of list) {
      const key = item.nombre.toLowerCase();
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, item);
        continue;
      }
      if (!existing.id && item.id) {
        byKey.set(key, { ...item, origen: item.origen === "catalogo" ? "catalogo" : existing.origen });
      }
    }
  }

  return [...byKey.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}
