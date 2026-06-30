import { TIPOS_OPERACION } from "./catalogos";
import { FORMULARIO_LABELS, type FormularioEspecializado, type TipoOperacion } from "./types";

const money = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  maximumFractionDigits: 2,
});

export function labelTipoOperacion(value: TipoOperacion) {
  return TIPOS_OPERACION.find((t) => t.value === value)?.label ?? value;
}

export function labelFormulario(value: FormularioEspecializado) {
  return FORMULARIO_LABELS[value] ?? value;
}

export function formatMontoArs(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return money.format(value);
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
