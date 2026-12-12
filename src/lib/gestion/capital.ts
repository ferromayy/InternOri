export const TIPOS_CAPITAL = [
  { value: "aporte", label: "Aporte de capital", caja: "entrada" as const },
  { value: "retiro", label: "Retiro de capital", caja: "salida" as const },
  {
    value: "prestamo_recibido",
    label: "Préstamo recibido",
    caja: "entrada" as const,
  },
  {
    value: "prestamo_otorgado",
    label: "Préstamo otorgado",
    caja: "salida" as const,
  },
  {
    value: "devolucion_prestamo",
    label: "Devolución de préstamo",
    caja: "salida" as const,
  },
] as const;

export type TipoCapital = (typeof TIPOS_CAPITAL)[number]["value"];

export function labelTipoCapital(value: string) {
  return TIPOS_CAPITAL.find((t) => t.value === value)?.label ?? value;
}

export function cajaTipoForCapital(value: string): "entrada" | "salida" | null {
  return TIPOS_CAPITAL.find((t) => t.value === value)?.caja ?? null;
}

export const TIPOS_ACTIVO = [
  { value: "equipo", label: "Equipo" },
  { value: "mobiliario", label: "Mobiliario" },
  { value: "vehiculo", label: "Vehículo" },
  { value: "inmueble", label: "Inmueble" },
  { value: "otro", label: "Otro" },
] as const;

export function labelTipoActivo(value: string) {
  return TIPOS_ACTIVO.find((t) => t.value === value)?.label ?? value;
}

export function labelEstadoActivo(value: string) {
  switch (value) {
    case "en_uso":
      return "En uso";
    case "en_reparacion":
      return "En reparación";
    case "baja":
      return "Baja";
    default:
      return value;
  }
}
