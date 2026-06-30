import type { TipoProductoServicio } from "./types";

export const TIPOS_PRODUCTO_SERVICIO: { value: TipoProductoServicio; label: string; hint: string }[] = [
  { value: "producto", label: "Producto", hint: "Bien físico o terminado que se produce o vende." },
  { value: "servicio", label: "Servicio", hint: "Prestación sin stock físico propio." },
];

export const UNIDADES_MATERIAL = [
  { value: "kg", label: "Kilogramos (kg)" },
  { value: "g", label: "Gramos (g)" },
  { value: "unidad", label: "Unidades" },
  { value: "litro", label: "Litros" },
  { value: "ml", label: "Mililitros (ml)" },
  { value: "m", label: "Metros (m)" },
  { value: "hora", label: "Horas" },
  { value: "servicio", label: "Servicio / ítem" },
] as const;

export const UNIDADES_PRODUCTO = [
  { value: "unidad", label: "Unidades" },
  { value: "kg", label: "Kilogramos (kg)" },
  { value: "g", label: "Gramos (g)" },
  { value: "saco", label: "Sacos" },
  { value: "caja", label: "Cajas" },
  { value: "litro", label: "Litros" },
  { value: "hora", label: "Horas" },
  { value: "servicio", label: "Servicio / ítem" },
] as const;
