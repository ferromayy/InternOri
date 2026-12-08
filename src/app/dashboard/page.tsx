import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: meta, error } = await supabase
    .from("meta")
    .select("key, value")
    .eq("key", "module")
    .maybeSingle();

  const connected = !error && meta;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
          Orí Gestión
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Dashboard</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Panel de inicio. Los indicadores financieros se sumarán en fases posteriores.
        </p>
      </header>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Estado de la base</h2>
        {connected ? (
          <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-400">
            Conectado a schema <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">gestion</code>
            {" · "}
            {String((meta.value as { name?: string })?.name ?? "ori-gestion")}
            {" v"}
            {String((meta.value as { version?: number })?.version ?? "?")}
          </p>
        ) : (
          <div className="mt-2 space-y-1 text-sm text-amber-800 dark:text-amber-300">
            <p>No se pudo leer <code>gestion.meta</code>.</p>
            {error ? <p className="text-xs opacity-80">{error.message}</p> : null}
            <p className="text-xs">
              Revisá que exista el schema expuesto y las migraciones 001/002.
            </p>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Próximo paso</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Cargá operaciones en{" "}
          <Link href="/dashboard/registros" className="font-medium text-sky-700 underline dark:text-sky-400">
            Registros
          </Link>
          {" "}
          o completá catálogos en{" "}
          <Link href="/dashboard/maestros" className="font-medium text-sky-700 underline dark:text-sky-400">
            Maestros
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
