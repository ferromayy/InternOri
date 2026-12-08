export const ESTADOS_OPERACION = [
  { value: "borrador", label: "Borrador" },
  { value: "confirmada", label: "Confirmada" },
  { value: "pendiente_clasificacion", label: "Pendiente de clasificación" },
  { value: "anulada", label: "Anulada" },
] as const;

export type EstadoOperacion = (typeof ESTADOS_OPERACION)[number]["value"];

export function labelEstado(value: string) {
  return ESTADOS_OPERACION.find((e) => e.value === value)?.label ?? value;
}

export function formatMoney(amount: number | string | null | undefined, codigo = "ARS") {
  const n = typeof amount === "string" ? Number(amount) : amount ?? 0;
  if (!Number.isFinite(n)) return "—";
  return `${codigo} ${n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export type LineaDraft = {
  key: string;
  elemento_id: string;
  descripcion: string;
  cantidad: string;
  unidad_medida_id: string;
  precio_unitario: string;
};
