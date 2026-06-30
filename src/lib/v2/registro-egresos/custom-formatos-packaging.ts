const STORAGE_KEY = "internori_v2_formatos_packaging_custom";

export function loadCustomFormatosPackaging(): string[] {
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

export function saveCustomFormatoPackaging(label: string): string[] {
  const trimmed = label.trim();
  if (!trimmed) return loadCustomFormatosPackaging();
  const current = loadCustomFormatosPackaging();
  if (current.some((x) => x.toLowerCase() === trimmed.toLowerCase())) return current;
  const next = [...current, trimmed];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
