export type TipoProductoServicio = "producto" | "servicio";

export type MaterialLinea = {
  localKey: string;
  id?: string;
  insumo_id: string;
  material: string;
  cantidad: string;
  unidad: string;
  notas: string;
};

export function createMaterialLinea(): MaterialLinea {
  return {
    localKey:
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `line-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    insumo_id: "",
    material: "",
    cantidad: "",
    unidad: "",
    notas: "",
  };
}

export type ProductoServicioDraft = {
  tipo: TipoProductoServicio | "";
  nombre: string;
  codigo: string;
  descripcion: string;
  unidad_medida: string;
  activo: boolean;
  notas: string;
  materiales: MaterialLinea[];
};

export const EMPTY_MATERIAL: MaterialLinea = createMaterialLinea();

export const EMPTY_PRODUCTO: ProductoServicioDraft = {
  tipo: "",
  nombre: "",
  codigo: "",
  descripcion: "",
  unidad_medida: "",
  activo: true,
  notas: "",
  materiales: [],
};
