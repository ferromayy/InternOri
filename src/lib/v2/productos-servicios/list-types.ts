import type { TipoProductoServicio } from "./types";

export type MaterialListItem = {
  id: string;
  insumo_id: string | null;
  material: string;
  cantidad: number;
  unidad: string;
  orden: number;
  notas: string | null;
  v2_insumo_materia_prima?: { id: string; nombre: string; unidad_default: string | null } | null;
};

export type PackagingHechoListItem = {
  id: string;
  formato_packaging_id: string | null;
  formato: string;
  cantidad: number;
  v2_formato_packaging?: { id: string; nombre: string } | null;
};

export type ProductoServicioListItem = {
  id: string;
  tipo: TipoProductoServicio;
  nombre: string;
  codigo: string | null;
  descripcion: string | null;
  unidad_medida: string;
  activo: boolean;
  notas: string | null;
  created_at: string;
  v2_producto_material: MaterialListItem[];
  v2_producto_packaging_hecho: PackagingHechoListItem[];
};
