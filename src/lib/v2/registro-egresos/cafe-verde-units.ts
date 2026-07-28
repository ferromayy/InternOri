/** Convierte la cantidad de etapa 1 a gramos para el formulario de café verde. */
export function etapaCantidadAGramos(cantidad: string, unidadMedida: string): string {
  const n = Number(String(cantidad).replace(",", "."));
  if (!Number.isFinite(n) || n <= 0) return cantidad;
  const u = unidadMedida.trim().toLowerCase();
  if (u === "kg" || u === "kilos" || u === "kilogramo" || u === "kilogramos") {
    return String(n * 1000);
  }
  return String(n);
}

/** Gramos del formulario → kilos en base de datos. */
export function gramosFormularioAKilos(gramos: number): number {
  return gramos / 1000;
}

/**
 * Kilos en DB → gramos para el formulario.
 * Registros viejos guardaron gramos en `kilos_recibidos` copiados desde etapa 1 (unidad g).
 */
export function kilosAlmacenadosAGramosFormulario(
  kilosEnDb: number,
  egresoCantidad?: number | null,
  egresoUnidad?: string | null,
): string {
  const unidad = (egresoUnidad ?? "").trim().toLowerCase();
  if (
    unidad === "g" &&
    egresoCantidad != null &&
    Number.isFinite(egresoCantidad) &&
    Math.abs(kilosEnDb - egresoCantidad) < 0.0001
  ) {
    return String(egresoCantidad);
  }
  return String(kilosEnDb * 1000);
}
