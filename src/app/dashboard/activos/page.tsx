import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { formatMoney } from "@/lib/gestion/operacion";
import { labelEstadoActivo, labelTipoActivo } from "@/lib/gestion/capital";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function ActivosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activo")
    .select(
      "id, nombre, tipo, estado, valor_adquisicion, fecha_adquisicion, moneda:moneda_id ( codigo )",
    )
    .is("anulado_at", null)
    .order("nombre")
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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Activos</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Bienes de uso: tostadora, molino, mobiliario, etc.
          </p>
        </div>
        <Link href="/dashboard/activos/nuevo" className={primaryButtonClassName}>
          Nuevo activo
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay activos.{" "}
          <Link href="/dashboard/activos/nuevo" className="font-medium text-sky-700 hover:underline">
            Cargar el primero
          </Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Valor</th>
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
                        href={`/dashboard/activos/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.nombre}
                      </Link>
                      {row.fecha_adquisicion ? (
                        <span className="mt-0.5 block text-xs text-zinc-500">
                          {row.fecha_adquisicion}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{labelTipoActivo(row.tipo)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.valor_adquisicion != null
                        ? formatMoney(
                            row.valor_adquisicion,
                            (mon as { codigo?: string } | null)?.codigo ?? "ARS",
                          )
                        : "—"}
                    </td>
                    <td className="px-4 py-3">{labelEstadoActivo(row.estado)}</td>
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
