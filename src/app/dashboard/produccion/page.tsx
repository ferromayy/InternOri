import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { labelEstadoProduccion } from "@/lib/gestion/produccion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function ProduccionPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orden_produccion")
    .select(
      "id, codigo, fecha, cantidad_verde, cantidad_tostada, merma_pct, rendimiento_pct, estado, verde:elemento_verde_id ( nombre ), tostado:elemento_tostado_id ( nombre )",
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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Producción
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Órdenes de tueste: primero el verde y el peso de la tanda; al terminar, el tostado y el
            peso final. El sistema calcula merma y rendimiento. El tostado no entra al stock hasta
            completar.
          </p>
        </div>
        <Link href="/dashboard/produccion/nuevo" className={primaryButtonClassName}>
          Nueva orden
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay órdenes.{" "}
          <Link
            href="/dashboard/produccion/nuevo"
            className="font-medium text-sky-700 hover:underline"
          >
            Crear la primera
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Verde → Tostado</th>
                <th className="px-4 py-3 font-medium">Pesos</th>
                <th className="px-4 py-3 font-medium">Merma</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const verde = Array.isArray(row.verde) ? row.verde[0] : row.verde;
                const tostado = Array.isArray(row.tostado) ? row.tostado[0] : row.tostado;
                return (
                  <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/produccion/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.fecha}
                      </Link>
                      {row.codigo ? (
                        <span className="mt-0.5 block font-mono text-xs text-zinc-500">
                          {row.codigo}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-700 dark:text-zinc-300">
                      {(verde as { nombre?: string } | null)?.nombre ?? "—"}
                      {" → "}
                      {(tostado as { nombre?: string } | null)?.nombre ?? "pendiente"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-zinc-600 dark:text-zinc-400">
                      {Number(row.cantidad_verde).toLocaleString("es-AR")}
                      {row.cantidad_tostada != null
                        ? ` → ${Number(row.cantidad_tostada).toLocaleString("es-AR")}`
                        : " → —"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.merma_pct != null ? `${Number(row.merma_pct)}%` : "—"}
                    </td>
                    <td className="px-4 py-3">{labelEstadoProduccion(row.estado)}</td>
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
