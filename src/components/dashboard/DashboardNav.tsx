"use client";

import { GESTION_NAV } from "@/lib/gestion/nav";
import Link from "next/link";
import { usePathname } from "next/navigation";

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const linkClass = mobile
    ? "flex min-h-[44px] items-center rounded-lg px-3 py-3 text-sm transition"
    : "block rounded-lg px-3 py-2 text-sm transition";

  return (
    <nav className="flex flex-col gap-1">
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Orí Gestión
      </p>
      <ul className="space-y-0.5">
        {GESTION_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          if (!item.ready) {
            return (
              <li key={item.href}>
                <span
                  className={`${linkClass} cursor-not-allowed text-zinc-400 dark:text-zinc-600`}
                  title="Próximamente"
                >
                  {item.label}
                  <span className="ml-2 text-[10px] uppercase tracking-wide">Pronto</span>
                </span>
              </li>
            );
          }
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
    </nav>
  );
}
