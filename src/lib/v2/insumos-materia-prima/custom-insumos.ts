const STORAGE_KEY = "internori_v2_insumos_materia_prima_custom";

export function loadCustomInsumosMateriaPrima(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveCustomInsumoMateriaPrima(label: string): string[] {
  const trimmed = label.trim();
  if (!trimmed) return loadCustomInsumosMateriaPrima();
  const current = loadCustomInsumosMateriaPrima();
  if (current.some((x) => x.toLowerCase() === trimmed.toLowerCase())) return current;
  const next = [...current, trimmed];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
