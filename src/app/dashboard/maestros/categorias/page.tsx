import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function CategoriasPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categoria")
    .select("id, codigo, nombre, orden, activo, tipo_operacion:tipo_operacion_id ( codigo, nombre )")
    .order("orden", { ascending: true });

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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Categorías</h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Categorías por tipo de operación. Abrí una para ver o agregar subcategorías.
          </p>
        </div>
        <Link href="/dashboard/maestros/categorias/nuevo" className={primaryButtonClassName}>
          Nueva categoría
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-zinc-500">No hay categorías.</p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => {
                const tipo = Array.isArray(row.tipo_operacion)
                  ? row.tipo_operacion[0]
                  : row.tipo_operacion;
                return (
                  <tr key={row.id} className="border-b border-zinc-100 dark:border-zinc-800">
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                      {(tipo as { nombre?: string } | null)?.nombre ?? "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{row.codigo}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/maestros/categorias/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.nombre}
                      </Link>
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
