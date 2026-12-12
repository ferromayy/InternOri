import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { formatMoney } from "@/lib/gestion/operacion";
import { labelTipoCapital } from "@/lib/gestion/capital";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function CapitalPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("movimiento_capital")
    .select(
      "id, tipo, monto, fecha, estado, contraparte, moneda:moneda_id ( codigo )",
    )
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            ← Dashboard
          </Link>
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Capital</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Aportes, retiros y préstamos. Al confirmar, impactan la caja.
          </p>
        </div>
        <Link href="/dashboard/capital/nuevo" className={primaryButtonClassName}>
          Nuevo movimiento
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay movimientos.{" "}
          <Link href="/dashboard/capital/nuevo" className="font-medium text-sky-700 hover:underline">
            Crear el primero
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Monto</th>
                <th className="px-4 py-3 font-medium">Contraparte</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const mon = Array.isArray(row.moneda) ? row.moneda[0] : row.moneda;
                return (
                  <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/capital/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.fecha}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{labelTipoCapital(row.tipo)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatMoney(
                        row.monto,
                        (mon as { codigo?: string } | null)?.codigo ?? "ARS",
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {row.contraparte ?? "—"}
                    </td>
                    <td className="px-4 py-3 capitalize">{row.estado}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
