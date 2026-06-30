"use client";

import { V2_DASHBOARD_BASE } from "@/lib/v2/constants";
import Link from "next/link";
import { useEffect, useState } from "react";

type Health = {
  ok: boolean;
  module?: string;
  hint?: string;
  error?: string;
};

export function V2HomePanel() {
  const [health, setHealth] = useState<Health | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v2/health")
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth({ ok: false, error: "Error de red" }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="rounded-2xl border border-sky-200 bg-sky-50 p-6 dark:border-sky-900 dark:bg-sky-950/40">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-800 dark:text-sky-300">
          Módulo nuevo
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">InternOri v2</h1>
        <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Libro de egresos, productos y servicios, y producción (tueste y fraccionado).
        </p>
      </header>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Estado de la base (v2)</h2>
        {loading ? (
          <p className="mt-2 text-sm text-zinc-500">Comprobando conexión…</p>
        ) : health?.ok ? (
          <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">
            Conectado. Tabla <code className="rounded bg-emerald-100 px-1 dark:bg-emerald-950">v2_meta</code> lista.
          </p>
        ) : (
          <div className="mt-2 space-y-2 text-sm text-amber-900 dark:text-amber-200">
            <p>Falta aplicar la migración del módulo v2 en Supabase.</p>
            {health?.hint ? <p className="text-xs text-zinc-600 dark:text-zinc-400">{health.hint}</p> : null}
            {health?.error ? (
              <p className="text-xs text-red-600 dark:text-red-400">{health.error}</p>
            ) : null}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900 dark:bg-sky-950/30">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Registro de egresos</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Formulario adaptativo según el tipo de operación que elijas al registrar un egreso.
        </p>
        <Link
          href="/dashboard/v2/registro-egresos"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
        >
          Abrir libro de egresos
        </Link>
      </section>

      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900 dark:bg-sky-950/30">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Productos y servicios</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Por comprar: productos y servicios con lista de materiales (BOM) por unidad.
        </p>
        <Link
          href="/dashboard/v2/productos-servicios"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
        >
          Abrir por comprar
        </Link>
      </section>

      <section className="rounded-2xl border border-sky-200 bg-sky-50 p-5 dark:border-sky-900 dark:bg-sky-950/30">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Producción</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Tueste y fraccionado del café, vinculados al libro de egresos v2 y al stock de tostado.
        </p>
        <Link
          href="/dashboard/v2/produccion"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
        >
          Abrir producción
        </Link>
      </section>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
        <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Estructura del módulo</h2>
        <ul className="mt-3 list-inside list-disc space-y-1">
          <li>Pantallas: <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">src/app/dashboard/v2/</code></li>
          <li>API: <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">src/app/api/v2/</code></li>
          <li>Lógica: <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">src/lib/v2/</code></li>
          <li>Tablas: <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">v2_*</code> en Supabase</li>
        </ul>
      </section>

      <p className="text-center text-xs text-zinc-500">
        Base del módulo: <span className="font-mono">{V2_DASHBOARD_BASE}</span>
      </p>
    </div>
  );
}
