import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { formatMoney, labelEstado } from "@/lib/gestion/operacion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function RegistrosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("operacion")
    .select(
      "id, codigo, fecha_operacion, monto_total, estado, tipo_operacion:tipo_operacion_id ( nombre ), categoria:categoria_id ( nombre ), moneda:moneda_id ( codigo )",
    )
    .order("fecha_operacion", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(100);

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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Registros</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Entrada única de operaciones. Confirmá borradores; el impacto en caja/stock llega en
            fases siguientes.
          </p>
        </div>
        <Link href="/dashboard/registros/nuevo" className={primaryButtonClassName}>
          Nueva operación
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay operaciones.{" "}
          <Link
            href="/dashboard/registros/nuevo"
            className="font-medium text-sky-700 hover:underline"
          >
            Crear la primera
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Monto</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const tipo = Array.isArray(row.tipo_operacion)
                  ? row.tipo_operacion[0]
                  : row.tipo_operacion;
                const cat = Array.isArray(row.categoria) ? row.categoria[0] : row.categoria;
                const mon = Array.isArray(row.moneda) ? row.moneda[0] : row.moneda;
                return (
                  <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/registros/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.fecha_operacion}
                      </Link>
                      {row.codigo ? (
                        <span className="mt-0.5 block font-mono text-xs text-zinc-500">
                          {row.codigo}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {(tipo as { nombre?: string } | null)?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {(cat as { nombre?: string } | null)?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatMoney(
                        row.monto_total,
                        (mon as { codigo?: string } | null)?.codigo ?? "ARS",
                      )}
                    </td>
                    <td className="px-4 py-3">{labelEstado(row.estado)}</td>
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
