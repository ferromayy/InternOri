import type { FormularioEspecializado, TipoOperacion } from "./types";

export const TIPOS_OPERACION: { value: TipoOperacion; label: string; hint?: string }[] = [
  { value: "capital_productivo", label: "Capital productivo", hint: "Maquinaria, equipos, activos productivos" },
  { value: "insumos_materia_prima", label: "Insumos / Materia prima", hint: "Insumos que entran al proceso productivo" },
  { value: "mercaderia_reventa", label: "Mercadería para reventa", hint: "Productos para revender sin transformar" },
  { value: "gastos_operativos", label: "Gastos operativos", hint: "Gastos del día a día de la operación" },
  { value: "servicios_contratados", label: "Servicios contratados", hint: "Servicios de terceros" },
  { value: "capital_humano", label: "Capital humano", hint: "Sueldos, honorarios, capacitación" },
  { value: "logistica_transporte", label: "Logística y transporte", hint: "Fletes, envíos, almacenaje" },
  { value: "comercial_ventas", label: "Comercial y ventas", hint: "Marketing, comisiones, ferias" },
  { value: "administracion_gestion", label: "Administración y gestión", hint: "Contabilidad, software, gestoría" },
  { value: "financieros", label: "Financieros", hint: "Intereses, comisiones bancarias" },
  { value: "impuestos_tasas", label: "Impuestos y tasas", hint: "Tributos y tasas municipales" },
  { value: "mantenimiento_reparaciones", label: "Mantenimiento y reparaciones", hint: "Reparación de equipos o instalaciones" },
  { value: "investigacion_desarrollo", label: "Investigación y desarrollo", hint: "I+D, pruebas, laboratorio" },
  { value: "grano_verde", label: "Grano verde", hint: "Compra de café verde con trazabilidad de lote" },
  { value: "otros", label: "Otros", hint: "No encaja en las categorías anteriores" },
];

export const UNIDADES_MEDIDA = [
  { value: "kg", label: "Kilogramos (kg)", grupo: "peso" },
  { value: "g", label: "Gramos (g)", grupo: "peso" },
  { value: "lb", label: "Libras (lb)", grupo: "peso" },
  { value: "saco", label: "Sacos", grupo: "empaque" },
  { value: "bolsa", label: "Bolsas", grupo: "empaque" },
  { value: "unidad", label: "Unidades", grupo: "conteo" },
  { value: "caja", label: "Cajas", grupo: "empaque" },
  { value: "litro", label: "Litros", grupo: "volumen" },
  { value: "ml", label: "Mililitros (ml)", grupo: "volumen" },
  { value: "m2", label: "Metros cuadrados (m²)", grupo: "superficie" },
  { value: "hora", label: "Horas", grupo: "tiempo" },
  { value: "mes", label: "Meses", grupo: "tiempo" },
  { value: "servicio", label: "Servicio / ítem", grupo: "abstracto" },
] as const;

/** Catálogo base de tipos de producto por formulario especializado. */
export const TIPOS_PRODUCTO_BASE: Record<FormularioEspecializado, string[]> = {
  cafe_verde: [
    "Café verde arabica",
    "Café verde robusta",
    "Microlote especial",
    "Blend verde",
    "Café verde orgánico",
    "Café verde descafeinado (verde)",
  ],
  insumo_productivo: [
    "Packaging (bolsas, latas, cajas)",
    "Etiquetas e impresión",
    "Gas / energía productiva",
    "Insumos de limpieza productiva",
    "Materiales de laboratorio",
    "Insumos de tostado",
    "Otros insumos productivos",
  ],
  activo_fijo: [
    "Tostadora",
    "Molino / molienda",
    "Báscula industrial",
    "Equipamiento de laboratorio",
    "Vehículo",
    "Mobiliario",
    "Herramientas y equipos menores",
    "Infraestructura / obra",
  ],
  servicio: [
    "Flete / transporte",
    "Honorarios profesionales",
    "Mantenimiento externo",
    "Servicios de cata / Q-grading",
    "Software / suscripción",
    "Seguros",
    "Capacitación",
    "Servicio genérico",
  ],
  generico: [
    "Gasto operativo",
    "Tributo / impuesto",
    "Comisión financiera",
    "Gasto administrativo",
    "Otro",
  ],
};

/** Formulario especializado según tipo de operación (regla fija, sin inferencia). */
export const OPERACION_A_FORMULARIO: Record<TipoOperacion, FormularioEspecializado> = {
  grano_verde: "cafe_verde",
  insumos_materia_prima: "insumo_productivo",
  capital_productivo: "activo_fijo",
  mercaderia_reventa: "insumo_productivo",
  gastos_operativos: "generico",
  servicios_contratados: "servicio",
  capital_humano: "servicio",
  logistica_transporte: "servicio",
  comercial_ventas: "servicio",
  administracion_gestion: "servicio",
  financieros: "generico",
  impuestos_tasas: "generico",
  mantenimiento_reparaciones: "servicio",
  investigacion_desarrollo: "servicio",
  otros: "generico",
};

/** Tipos de producto sugeridos según tipo de operación. */
export const TIPOS_PRODUCTO_POR_OPERACION: Record<TipoOperacion, string[]> = {
  grano_verde: TIPOS_PRODUCTO_BASE.cafe_verde,
  insumos_materia_prima: TIPOS_PRODUCTO_BASE.insumo_productivo,
  capital_productivo: TIPOS_PRODUCTO_BASE.activo_fijo,
  mercaderia_reventa: ["Café tostado para reventa", "Accesorios", "Merchandising", "Otro producto"],
  gastos_operativos: TIPOS_PRODUCTO_BASE.generico,
  servicios_contratados: TIPOS_PRODUCTO_BASE.servicio,
  capital_humano: ["Sueldos", "Honorarios", "Capacitación", "Beneficios"],
  logistica_transporte: ["Flete nacional", "Flete internacional", "Almacenaje", "Courier"],
  comercial_ventas: ["Marketing", "Comisiones", "Ferias", "Publicidad"],
  administracion_gestion: ["Contabilidad", "Software", "Gestoría", "Legales"],
  financieros: ["Intereses", "Comisiones bancarias", "Seguros financieros"],
  impuestos_tasas: ["IVA", "Ingresos brutos", "Tasa municipal", "Otro tributo"],
  mantenimiento_reparaciones: ["Reparación de maquinaria", "Repuestos", "Servicio técnico"],
  investigacion_desarrollo: ["Pruebas de laboratorio", "Desarrollo de blend", "I+D"],
  otros: TIPOS_PRODUCTO_BASE.generico,
};

export const PROCESOS_CAFE = [
  "Lavado (washed)",
  "Natural",
  "Honey",
  "Semi-lavado",
  "Experimental / anaeróbico",
  "Otro",
];

export const CERTIFICADOS_CAFE = [
  "Orgánico",
  "Fair Trade",
  "Rainforest Alliance",
  "UTZ",
  "Bird Friendly",
  "Direct Trade",
  "Sin certificación",
];

/** Áreas del negocio (centro de costo) — desplegable con opción de agregar otras. */
export const AREAS_NEGOCIO_BASE = [
  "Producción",
  "Tostado",
  "Comercial y ventas",
  "Logística",
  "Administración",
  "Marketing",
  "Mantenimiento",
  "Laboratorio / calidad",
  "General",
] as const;

/** Formatos / tipos de packaging — desplegable con opción de agregar otros. */
export const FORMATOS_PACKAGING_BASE = [
  "Bolsa con válvula",
  "Bolsa sin válvula",
  "Bolsa sostenible / kraft",
  "Lata",
  "Caja",
  "Sobre",
  "Etiqueta / sticker",
  "Film / flowpack",
  "Tapón / válvula suelta",
  "Cinta / selladora",
  "Otro packaging",
] as const;
