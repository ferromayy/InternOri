const STORAGE_KEY = "internori_v2_tipos_producto_custom";

export function loadCustomProductTypes(): string[] {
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

export function saveCustomProductType(label: string): string[] {
  const trimmed = label.trim();
  if (!trimmed) return loadCustomProductTypes();
  const current = loadCustomProductTypes();
  if (current.some((x) => x.toLowerCase() === trimmed.toLowerCase())) return current;
  const next = [...current, trimmed];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
