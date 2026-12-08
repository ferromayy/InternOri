import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type CountResult = { label: string; count: number | null; error?: string; href?: string };

async function countTable(
  label: string,
  table: string,
  href?: string,
): Promise<CountResult> {
  const supabase = await createClient();
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) return { label, count: null, error: error.message, href };
  return { label, count: count ?? 0, href };
}

export default async function MaestrosPage() {
  const cards = await Promise.all([
    countTable("Tipos de operación", "tipo_operacion"),
    countTable("Categorías", "categoria", "/dashboard/maestros/categorias"),
    countTable("Subcategorías", "subcategoria"),
    countTable("Elementos", "elemento", "/dashboard/maestros/elementos"),
    countTable("Proveedores", "proveedor", "/dashboard/maestros/proveedores"),
    countTable("Cuentas financieras", "cuenta_financiera", "/dashboard/maestros/cuentas"),
    countTable("Monedas", "moneda"),
    countTable("Unidades de medida", "unidad_medida"),
    countTable("Ubicaciones", "ubicacion", "/dashboard/maestros/ubicaciones"),
  ]);

  const maestrosReady = cards.every((c) => c.error == null);
  const missing002 = cards.some(
    (c) => c.error && /categoria|elemento|proveedor|cuenta_financiera|ubicacion|subcategoria/i.test(c.label + (c.error ?? "")),
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <Link href="/dashboard" className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400">
          ← Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Maestros</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Catálogos reutilizables del sistema. Acá se administran categorías, elementos, proveedores y
          cuentas.
        </p>
      </header>

      {!maestrosReady ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          Faltan tablas de maestros. Ejecutá{" "}
          <code className="rounded bg-amber-100 px-1 dark:bg-amber-900">supabase/migrations/002_gestion_maestros.sql</code>{" "}
          en el SQL Editor
          {missing002 ? " (migración 002)." : "."}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{card.label}</p>
            {card.error ? (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{card.error}</p>
            ) : (
              <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                {card.count}
              </p>
            )}
            {card.href && !card.error ? (
              <Link
                href={card.href}
                className="mt-3 inline-block text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
              >
                Abrir →
              </Link>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
