import { OPERACION_A_FORMULARIO } from "./catalogos";
import { gramosFormularioAKilos } from "./cafe-verde-units";
import { formularioPorOperacion } from "./classify";
import type {
  EtapaGeneral,
  FormularioEspecializado,
  RegistroEgresoDraft,
  TipoOperacion,
} from "./types";

const TIPOS_OPERACION_VALIDOS = new Set(Object.keys(OPERACION_A_FORMULARIO));

function text(val: unknown) {
  return typeof val === "string" ? val.trim() : "";
}

function num(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const n = Number(String(val).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function costoNum(val: unknown): number {
  if (val === null || val === undefined || val === "") return 0;
  const n = Number(String(val).replace(",", "."));
  return Number.isFinite(n) ? n : NaN;
}

function parseGeneral(raw: unknown): { ok: true; data: EtapaGeneral } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Datos generales inválidos" };
  const g = raw as Record<string, unknown>;
  const tipoOperacion = text(g.tipoOperacion);
  const descripcion = text(g.descripcion);
  const unidadMedida = text(g.unidadMedida);
  const cantidad = text(g.cantidad);

  if (!TIPOS_OPERACION_VALIDOS.has(tipoOperacion)) {
    return { ok: false, error: "Tipo de operación inválido" };
  }
  if (!descripcion) return { ok: false, error: "Completá la descripción" };
  if (!unidadMedida) return { ok: false, error: "Elegí la unidad de medida" };
  const qty = num(cantidad);
  if (qty === null || qty <= 0) return { ok: false, error: "Cantidad inválida" };

  const costo = costoNum(g.costo);
  if (!Number.isFinite(costo) || costo < 0) return { ok: false, error: "Costo inválido" };
  const otrosCostos = costoNum(g.otros_costos);
  if (!Number.isFinite(otrosCostos) || otrosCostos < 0) {
    return { ok: false, error: "Otros costos inválidos" };
  }

  return {
    ok: true,
    data: {
      tipoOperacion: tipoOperacion as TipoOperacion,
      descripcion,
      unidadMedida,
      cantidad,
      tipo_cambio_usd: text(g.tipo_cambio_usd),
      costo: text(g.costo) || "0",
      otros_costos: text(g.otros_costos) || "0",
      detalle_otros_costos: text(g.detalle_otros_costos),
    },
  };
}

function montoTotalGeneral(general: EtapaGeneral) {
  return costoNum(general.costo) + costoNum(general.otros_costos);
}

function extractMeta(
  formulario: FormularioEspecializado,
  detalle: Record<string, unknown>,
): { fecha: string | null; proveedor: string | null } {
  switch (formulario) {
    case "cafe_verde":
      return {
        fecha: text(detalle.fecha_compra) || null,
        proveedor: text(detalle.proveedor) || null,
      };
    case "insumo_productivo":
      return {
        fecha: text(detalle.fecha_ingreso) || null,
        proveedor: text(detalle.proveedor) || null,
      };
    case "activo_fijo":
      return {
        fecha: text(detalle.fecha_adquisicion) || null,
        proveedor: text(detalle.proveedor) || null,
      };
    case "servicio":
      return {
        fecha: text(detalle.periodo_desde) || null,
        proveedor: text(detalle.prestador) || null,
      };
    case "generico":
      return {
        fecha: text(detalle.fecha) || null,
        proveedor: null,
      };
    default:
      return { fecha: null, proveedor: null };
  }
}

function buildDetalleEgreso(
  formulario: FormularioEspecializado,
  detalle: Record<string, unknown>,
  general: EtapaGeneral,
  tipoCambioUsd: number | null,
): Record<string, unknown> {
  const extras = {
    costo: costoNum(general.costo),
    otros_costos: costoNum(general.otros_costos),
    detalle_otros_costos: text(general.detalle_otros_costos) || null,
    tipo_cambio_usd: tipoCambioUsd,
  };

  if (formulario === "cafe_verde") {
    return {
      fotos_count: num(detalle.fotos_count) ?? 0,
      ...extras,
    };
  }

  const { moneda: _moneda, moneda_precio: _mp, tipo_cambio_usd: _tc, ...rest } = detalle;
  return {
    ...rest,
    ...extras,
  };
}

function validateCafeVerdeDetalle(
  detalle: Record<string, unknown>,
  costoTotal: number,
): { ok: true; data: Record<string, unknown> } | { ok: false; error: string } {
  const lote_interno = text(detalle.lote_interno);
  const origen = text(detalle.origen);
  const productor = text(detalle.productor);
  const variedad = text(detalle.variedad);
  const proceso = text(detalle.proceso);
  const gramos_recibidos = num(detalle.kilos_recibidos);
  const fecha_compra = text(detalle.fecha_compra);
  const proveedor = text(detalle.proveedor);

  if (!lote_interno || !origen || !variedad || !proceso) {
    return { ok: false, error: "Completá los campos obligatorios del lote de café verde" };
  }
  if (gramos_recibidos === null || gramos_recibidos <= 0) {
    return { ok: false, error: "Gramos recibidos inválidos" };
  }
  if (!fecha_compra) return { ok: false, error: "Fecha de compra obligatoria" };
  if (!proveedor) return { ok: false, error: "Proveedor obligatorio" };

  const kilos_recibidos = gramosFormularioAKilos(gramos_recibidos);
  const precio_por_kg = costoTotal / kilos_recibidos;

  const certificados = Array.isArray(detalle.certificados)
    ? detalle.certificados.filter((c) => typeof c === "string")
    : [];

  return {
    ok: true,
    data: {
      lote_interno,
      origen,
      region: text(detalle.region) || null,
      productor: productor || "",
      finca: text(detalle.finca) || null,
      variedad,
      proceso,
      cosecha: text(detalle.cosecha) || null,
      altitud_msnm: num(detalle.altitud_msnm),
      humedad_pct: num(detalle.humedad_pct),
      actividad_agua: num(detalle.actividad_agua),
      densidad_g_l: num(detalle.densidad_g_l),
      puntaje_sca: num(detalle.puntaje_sca),
      precio_por_kg,
      moneda_precio: "ARS",
      kilos_recibidos,
      importador: text(detalle.importador) || null,
      numero_factura: text(detalle.numero_factura) || null,
      certificados,
      notas_calidad: text(detalle.notas_calidad) || null,
      notas_trazabilidad: text(detalle.notas_trazabilidad) || null,
    },
  };
}

export type EgresoInsertPayload = {
  egreso: {
    tipo_operacion: TipoOperacion;
    formulario: FormularioEspecializado;
    descripcion: string;
    unidad_medida: string;
    cantidad: number;
    tipo_producto: string;
    fecha_egreso: string | null;
    monto_total: number | null;
    moneda: string;
    proveedor: string | null;
    detalle: Record<string, unknown>;
  };
  cafe_verde: Record<string, unknown> | null;
};

export function validateRegistroEgresoInput(
  body: unknown,
): { ok: true; data: EgresoInsertPayload } | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Datos inválidos" };
  const b = body as Record<string, unknown>;

  const generalParsed = parseGeneral(b.general);
  if (!generalParsed.ok) return generalParsed;

  const tipoProducto = text(b.tipoProducto);
  if (!tipoProducto) return { ok: false, error: "Elegí el tipo de producto" };

  const detalle =
    b.detalle && typeof b.detalle === "object" && !Array.isArray(b.detalle)
      ? (b.detalle as Record<string, unknown>)
      : {};

  const general = generalParsed.data;
  const formulario = formularioPorOperacion(general.tipoOperacion as TipoOperacion);
  const { fecha, proveedor } = extractMeta(formulario, detalle);
  const cantidad = num(general.cantidad);
  if (cantidad === null) return { ok: false, error: "Cantidad inválida" };

  const montoTotal = montoTotalGeneral(general);

  let cafe_verde: Record<string, unknown> | null = null;
  const tipoCambioUsd = num(general.tipo_cambio_usd);

  if (formulario === "cafe_verde") {
    const cv = validateCafeVerdeDetalle(detalle, costoNum(general.costo));
    if (!cv.ok) return cv;
    cafe_verde = cv.data;
  }

  return {
    ok: true,
    data: {
      egreso: {
        tipo_operacion: general.tipoOperacion as TipoOperacion,
        formulario,
        descripcion: general.descripcion,
        unidad_medida: general.unidadMedida,
        cantidad,
        tipo_producto: tipoProducto,
        fecha_egreso: fecha,
        monto_total: montoTotal,
        moneda: "ARS",
        proveedor,
        detalle: buildDetalleEgreso(formulario, detalle, general, tipoCambioUsd),
      },
      cafe_verde,
    },
  };
}

export function draftToApiBody(draft: RegistroEgresoDraft) {
  return {
    general: draft.general,
    tipoProducto: draft.tipoProducto,
    detalle: draft.detalle,
  };
}
