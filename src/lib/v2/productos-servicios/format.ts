import { TIPOS_PRODUCTO_SERVICIO } from "./catalogos";
import type { TipoProductoServicio } from "./types";

export function labelTipoProductoServicio(value: TipoProductoServicio) {
  return TIPOS_PRODUCTO_SERVICIO.find((t) => t.value === value)?.label ?? value;
}

export function formatFecha(value: string | null | undefined) {
  if (!value) return "—";
  const d = value.includes("T") ? new Date(value) : new Date(`${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-AR");
}

export function formatCantidad(cantidad: number, unidad: string) {
  const n = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 4 }).format(cantidad);
  return `${n} ${unidad}`;
}

export function shortId(id: string) {
  return id.slice(0, 8);
}
