import { primaryButtonClassName } from "@/components/maestros/form-styles";
import { labelTipoCuenta } from "@/lib/gestion/catalogos";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function CuentasPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cuenta_financiera")
    .select("id, nombre, tipo, activo, moneda:moneda_id ( codigo )")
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
          <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Cuentas financieras
          </h1>
        </div>
        <Link href="/dashboard/maestros/cuentas/nuevo" className={primaryButtonClassName}>
          Nueva cuenta
        </Link>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : !data?.length ? (
        <p className="text-sm text-zinc-500">
          Sin cuentas.{" "}
          <Link href="/dashboard/maestros/cuentas/nuevo" className="font-medium text-sky-700 hover:underline">
            Crear una
          </Link>
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Moneda</th>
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
                        href={`/dashboard/maestros/cuentas/${row.id}`}
                        className="font-medium text-sky-700 hover:underline dark:text-sky-400"
                      >
                        {row.nombre}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{labelTipoCuenta(row.tipo)}</td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {(mon as { codigo?: string } | null)?.codigo ?? "—"}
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
