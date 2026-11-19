export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
        InternOri
      </p>
      <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Inicio</h1>
      <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        Sesión iniciada. Este es el esqueleto del proyecto: login + conexión a Supabase.
        La lógica de negocio se arma desde acá.
      </p>
    </div>
  );
}
