import { formatMoney } from "@/lib/gestion/operacion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function ComprasPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("compra")
    .select(
      "id, fecha, total, estado, anulado_at, operacion_id, proveedor:proveedor_id ( nombre ), moneda:moneda_id ( codigo )",
    )
    .order("fecha", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Compras</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Compras y recepciones al confirmar egresos con líneas. El stock se ve en Inventario.
        </p>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay compras. Confirmá un egreso con líneas de elementos.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Proveedor</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium">Origen</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const prov = Array.isArray(row.proveedor) ? row.proveedor[0] : row.proveedor;
                const mon = Array.isArray(row.moneda) ? row.moneda[0] : row.moneda;
                return (
                  <tr
                    key={row.id}
                    className={`border-b border-zinc-100 dark:border-zinc-800 ${
                      row.anulado_at ? "opacity-50 line-through" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/compras/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.fecha}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {(prov as { nombre?: string } | null)?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatMoney(
                        row.total,
                        (mon as { codigo?: string } | null)?.codigo ?? "ARS",
                      )}
                    </td>
                    <td className="px-4 py-3 capitalize">{row.estado.replaceAll("_", " ")}</td>
                    <td className="px-4 py-3">
                      {row.operacion_id ? (
                        <Link
                          href={`/dashboard/registros/${row.operacion_id}`}
                          className="text-sky-700 hover:underline dark:text-sky-400"
                        >
                          Operación
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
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
