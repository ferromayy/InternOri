export function formatFecha(value: string | null | undefined) {
  if (!value) return "—";
  const d = value.includes("T") ? new Date(value) : new Date(`${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("es-AR");
}

export function formatGr(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(value)} g`;
}

export function buildCodigoFraccionado(loteInterno: string) {
  const base = loteInterno
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-]/g, "")
    .slice(0, 20);
  const suffix = Date.now().toString(36).slice(-5).toUpperCase();
  return `F-${base || "LOTE"}-${suffix}`;
}
