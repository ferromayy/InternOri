import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { labelTipoElemento } from "@/lib/gestion/catalogos";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function ElementosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("elemento")
    .select("id, nombre, tipo_elemento, codigo, activo, unidad_medida:unidad_medida_id ( codigo )")
    .order("nombre", { ascending: true })
    .limit(200);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href="/dashboard/maestros"
            className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            ← Maestros
          </Link>
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Elementos</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Catálogo central (café, packaging, insumos, etc.).
          </p>
        </div>
        <Link href="/dashboard/maestros/elementos/nuevo" className={primaryButtonClassName}>
          Nuevo elemento
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay elementos.{" "}
          <Link href="/dashboard/maestros/elementos/nuevo" className="font-medium text-sky-700 hover:underline">
            Crear el primero
          </Link>
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Unidad</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const um = Array.isArray(row.unidad_medida)
                  ? row.unidad_medida[0]
                  : row.unidad_medida;
                return (
                  <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/maestros/elementos/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.nombre}
                      </Link>
                      {row.codigo ? (
                        <span className="mt-0.5 block font-mono text-xs text-zinc-500">{row.codigo}</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {labelTipoElemento(row.tipo_elemento)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {(um as { codigo?: string } | null)?.codigo ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {row.activo ? "Activo" : "Inactivo"}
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
