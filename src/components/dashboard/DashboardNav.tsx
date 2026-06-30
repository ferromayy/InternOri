"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const v2Sections = [
  { href: "/dashboard/v2", label: "Inicio", exact: true },
  { href: "/dashboard/v2/registro-egresos", label: "Libro de egresos", exact: true },
  { href: "/dashboard/v2/registro-egresos/nuevo", label: "Nuevo egreso" },
  { href: "/dashboard/v2/productos-servicios", label: "Productos y servicios", exact: true },
  { href: "/dashboard/v2/productos-servicios/packaging-hecho", label: "Packaging hecho" },
  { href: "/dashboard/v2/productos-servicios/nuevo", label: "Nuevo producto / servicio" },
  { href: "/dashboard/v2/produccion", label: "Producción", exact: true },
] as const;

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();

  const linkClass = mobile
    ? "flex min-h-[44px] items-center rounded-lg px-3 py-3 text-sm transition"
    : "block rounded-lg px-3 py-2 text-sm transition";

  return (
    <nav className="flex flex-col gap-6">
      <div>
        <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          InternOri
        </p>
        <ul className="space-y-0.5">
          {v2Sections.map((item) => {
            const active =
              "exact" in item && item.exact
                ? isActive(pathname, item.href, true)
                : isActive(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`${linkClass} ${
                    active
                      ? "bg-sky-100 font-medium text-sky-950 dark:bg-sky-950/50 dark:text-sky-100"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
