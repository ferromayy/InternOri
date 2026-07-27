import type { ProductoServicioListItem } from "./list-types";
import { createMaterialLinea, type ProductoServicioDraft } from "./types";

/** Reconstruye el draft del formulario a partir de un producto / servicio guardado. */
export function productoToDraft(item: ProductoServicioListItem): ProductoServicioDraft {
  const materiales = [...(item.v2_producto_material ?? [])]
    .sort((a, b) => a.orden - b.orden)
    .map((line) => {
      const base = createMaterialLinea();
      return {
        ...base,
        id: line.id,
        insumo_id: line.insumo_id ?? "",
        material: line.v2_insumo_materia_prima?.nombre ?? line.material,
        cantidad: String(line.cantidad),
        unidad: line.unidad,
        notas: line.notas ?? "",
      };
    });

  return {
    tipo: item.tipo,
    nombre: item.nombre,
    codigo: item.codigo ?? "",
    descripcion: item.descripcion ?? "",
    unidad_medida: item.unidad_medida,
    activo: item.activo,
    notas: item.notas ?? "",
    materiales,
  };
}
