import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function UbicacionesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ubicacion")
    .select("id, nombre, descripcion, activo")
    .order("nombre");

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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Ubicaciones</h1>
        </div>
        <Link href="/dashboard/maestros/ubicaciones/nuevo" className={primaryButtonClassName}>
          Nueva ubicación
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-zinc-500">
          Sin ubicaciones.{" "}
          <Link
            href="/dashboard/maestros/ubicaciones/nuevo"
            className="font-medium text-sky-700 hover:underline"
          >
            Crear una
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {data.map((row) => (
            <li key={row.id} className="flex items-start justify-between gap-3 px-4 py-3">
              <div>
                <Link
                  href={`/dashboard/maestros/ubicaciones/${row.id}`}
                  className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  {row.nombre}
                </Link>
                {row.descripcion ? (
                  <p className="text-sm text-zinc-500">{row.descripcion}</p>
                ) : null}
              </div>
              <span className="text-xs text-zinc-500">{row.activo ? "Activo" : "Inactivo"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
