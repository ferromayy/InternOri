/** Helpers para leer FormData en server actions de maestros. */

export function requiredString(formData: FormData, key: string): string {
  const value = formData.get(key);
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Falta el campo: ${key}`);
  }
  return value.trim();
}

export function optionalString(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function optionalNumber(formData: FormData, key: string): number | null {
  const raw = optionalString(formData, key);
  if (raw == null) return null;
  const n = Number(raw.replace(",", "."));
  if (!Number.isFinite(n)) throw new Error(`Número inválido en ${key}`);
  return n;
}

export function checkboxOn(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

export function optionalUuid(formData: FormData, key: string): string | null {
  const value = optionalString(formData, key);
  if (!value) return null;
  return value;
}
