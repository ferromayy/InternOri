export type TipoOperacion =
  | "capital_productivo"
  | "insumos_materia_prima"
  | "mercaderia_reventa"
  | "gastos_operativos"
  | "servicios_contratados"
  | "capital_humano"
  | "logistica_transporte"
  | "comercial_ventas"
  | "administracion_gestion"
  | "financieros"
  | "impuestos_tasas"
  | "mantenimiento_reparaciones"
  | "investigacion_desarrollo"
  | "grano_verde"
  | "otros";

export type FormularioEspecializado =
  | "cafe_verde"
  | "insumo_productivo"
  | "activo_fijo"
  | "servicio"
  | "generico";

export type EtapaGeneral = {
  tipoOperacion: TipoOperacion | "";
  descripcion: string;
  unidadMedida: string;
  cantidad: string;
  tipo_cambio_usd: string;
  costo: string;
  otros_costos: string;
  detalle_otros_costos: string;
};

export type Clasificacion = {
  formulario: FormularioEspecializado;
  operacionLabel: string;
  tiposProductoSugeridos: string[];
};

export type RegistroEgresoDraft = {
  general: EtapaGeneral;
  clasificacion: Clasificacion | null;
  tipoProducto: string;
  detalle: Record<string, unknown>;
};

export const FORMULARIO_LABELS: Record<FormularioEspecializado, string> = {
  cafe_verde: "Compra de café verde (trazabilidad completa)",
  insumo_productivo: "Insumo productivo / inventario",
  activo_fijo: "Activo fijo",
  servicio: "Servicio contratado",
  generico: "Registro genérico de egreso",
};
