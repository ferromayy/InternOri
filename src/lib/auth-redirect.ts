/** Rutas internas permitidas después del login (evita open redirect). */
export function safeRedirectPath(from: string | null | undefined): string {
  if (!from || typeof from !== "string") return "/dashboard/v2";

  let path = from.trim();
  if (!path.startsWith("/")) return "/dashboard/v2";
  if (path.startsWith("//")) return "/dashboard/v2";
  if (path.includes("://")) return "/dashboard/v2";

  if (path === "/" || path === "/dashboard") return "/dashboard/v2";
  if (!path.startsWith("/dashboard/v2")) return "/dashboard/v2";

  return path;
}

const ROUTE_LABELS: Record<string, string> = {
  "/dashboard/v2": "Inicio",
  "/dashboard/v2/registro-egresos": "Libro de egresos",
  "/dashboard/v2/registro-egresos/nuevo": "Nuevo egreso",
  "/dashboard/v2/productos-servicios": "Productos y servicios",
  "/dashboard/v2/productos-servicios/packaging-hecho": "Packaging hecho",
  "/dashboard/v2/productos-servicios/nuevo": "Nuevo producto / servicio",
  "/dashboard/v2/produccion": "Producción",
};

export function labelRedirectPath(path: string): string {
  const base = path.split("#")[0]?.split("?")[0] ?? path;
  if (ROUTE_LABELS[base]) return ROUTE_LABELS[base];
  if (base.startsWith("/dashboard/v2")) return "Módulo v2";
  return "tu destino";
}

/** Enlaces para guardar en el celular (formularios de carga). */
export const QUICK_FORM_LINKS = [
  {
    href: "/dashboard/v2/registro-egresos/nuevo",
    label: "Nuevo egreso",
  },
  {
    href: "/dashboard/v2/productos-servicios/nuevo",
    label: "Nuevo producto / servicio",
  },
  {
    href: "/dashboard/v2/produccion",
    label: "Producción · tueste / fraccionado",
  },
] as const;
