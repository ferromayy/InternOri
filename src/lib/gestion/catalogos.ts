export const TIPOS_ELEMENTO = [
  { value: "cafe_verde", label: "Café verde" },
  { value: "cafe_tostado", label: "Café tostado" },
  { value: "packaging", label: "Packaging" },
  { value: "insumo", label: "Insumo" },
  { value: "servicio", label: "Servicio" },
  { value: "herramienta", label: "Herramienta" },
  { value: "maquinaria", label: "Maquinaria" },
  { value: "otro", label: "Otro" },
] as const;

export type TipoElemento = (typeof TIPOS_ELEMENTO)[number]["value"];

export const TIPOS_CUENTA = [
  { value: "efectivo", label: "Efectivo" },
  { value: "banco", label: "Banco" },
  { value: "billetera", label: "Billetera" },
  { value: "otro", label: "Otro" },
] as const;

export type TipoCuenta = (typeof TIPOS_CUENTA)[number]["value"];

export function labelTipoElemento(value: string) {
  return TIPOS_ELEMENTO.find((t) => t.value === value)?.label ?? value;
}

export function labelTipoCuenta(value: string) {
  return TIPOS_CUENTA.find((t) => t.value === value)?.label ?? value;
}
