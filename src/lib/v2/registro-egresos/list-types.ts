import type { FormularioEspecializado, TipoOperacion } from "./types";

export type EgresoListItem = {
  id: string;
  tipo_operacion: TipoOperacion;
  formulario: FormularioEspecializado;
  descripcion: string;
  unidad_medida: string;
  cantidad: number;
  tipo_producto: string;
  fecha_egreso: string | null;
  monto_total: number | null;
  moneda: string | null;
  proveedor: string | null;
  detalle: Record<string, unknown>;
  created_at: string;
  v2_egreso_cafe_verde: {
    lote_interno: string;
    origen: string;
    productor: string;
    variedad: string;
  } | null;
};
