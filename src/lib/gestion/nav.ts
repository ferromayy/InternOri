export type NavItem = {
  href: string;
  label: string;
  ready?: boolean;
};

/** Menú de módulos Orí Gestión. `ready: false` = visible pero aún no implementado. */
export const GESTION_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", ready: true },
  { href: "/dashboard/registros", label: "Registros", ready: true },
  { href: "/dashboard/finanzas", label: "Finanzas", ready: false },
  { href: "/dashboard/compras", label: "Compras", ready: false },
  { href: "/dashboard/inventario", label: "Inventario", ready: false },
  { href: "/dashboard/produccion", label: "Producción", ready: false },
  { href: "/dashboard/capital", label: "Capital", ready: false },
  { href: "/dashboard/activos", label: "Activos", ready: false },
  { href: "/dashboard/maestros", label: "Maestros", ready: true },
  { href: "/dashboard/informes", label: "Informes", ready: false },
  { href: "/dashboard/configuracion", label: "Configuración", ready: false },
];
