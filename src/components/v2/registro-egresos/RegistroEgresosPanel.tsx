"use client";

import { TIPOS_OPERACION } from "@/lib/v2/registro-egresos/catalogos";
import {
  formatCantidad,
  formatFecha,
  formatMontoArs,
  labelFormulario,
  labelTipoOperacion,
  shortId,
} from "@/lib/v2/registro-egresos/format";
import type { EgresoListItem } from "@/lib/v2/registro-egresos/list-types";
import type { TipoOperacion } from "@/lib/v2/registro-egresos/types";
import { confirmDelete, RowActions } from "@/components/v2/ui/RowActions";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{value}</p>
      {sub ? <p className="mt-1 text-xs text-zinc-500">{sub}</p> : null}
    </div>
  );
}

function DetalleRow({ item }: { item: EgresoListItem }) {
  const detalle = item.detalle ?? {};
  const cafe = item.v2_egreso_cafe_verde;

  return (
    <div className="space-y-3 border-t border-zinc-100 bg-zinc-50/80 px-4 py-4 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <p>
          <span className="text-zinc-500">Cantidad:</span>{" "}
          {formatCantidad(item.cantidad, item.unidad_medida)}
        </p>
        <p>
          <span className="text-zinc-500">Tipo de producto:</span> {item.tipo_producto}
        </p>
        <p>
          <span className="text-zinc-500">Formulario:</span> {labelFormulario(item.formulario)}
        </p>
        {detalle.costo != null && detalle.costo !== "" ? (
          <p>
            <span className="text-zinc-500">Costo:</span>{" "}
            {formatMontoArs(Number(detalle.costo))}
          </p>
        ) : null}
        {detalle.otros_costos != null && detalle.otros_costos !== "" ? (
          <p>
            <span className="text-zinc-500">Otros costos:</span>{" "}
            {formatMontoArs(Number(detalle.otros_costos))}
          </p>
        ) : null}
        {detalle.detalle_otros_costos ? (
          <p className="sm:col-span-2">
            <span className="text-zinc-500">Detalle otros costos:</span>{" "}
            {String(detalle.detalle_otros_costos)}
          </p>
        ) : null}
        {detalle.tipo_cambio_usd != null && detalle.tipo_cambio_usd !== "" ? (
          <p>
            <span className="text-zinc-500">Dólar del día:</span>{" "}
            {String(detalle.tipo_cambio_usd)}
          </p>
        ) : null}
        <p>
          <span className="text-zinc-500">Registrado:</span> {formatFecha(item.created_at)}
        </p>
        <p>
          <span className="text-zinc-500">ID:</span>{" "}
          <code className="rounded bg-zinc-200 px-1 text-xs dark:bg-zinc-800">{item.id}</code>
        </p>
      </div>

      {cafe ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
            Café verde
          </p>
          <p className="mt-1">
            Lote {cafe.lote_interno} · {cafe.variedad} · {cafe.origen}
            {cafe.productor?.trim() ? ` · ${cafe.productor}` : ""}
          </p>
        </div>
      ) : null}

      {Object.keys(detalle).length > 0 ? (
        <details className="text-xs text-zinc-600 dark:text-zinc-400">
          <summary className="cursor-pointer font-medium text-zinc-700 dark:text-zinc-300">
            Ver datos adicionales
          </summary>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-zinc-900 p-3 text-zinc-100">
            {JSON.stringify(detalle, null, 2)}
          </pre>
        </details>
      ) : null}
    </div>
  );
}

export function RegistroEgresosPanel() {
  const router = useRouter();
  const [items, setItems] = useState<EgresoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtroOperacion, setFiltroOperacion] = useState<TipoOperacion | "">("");
  const [expandido, setExpandido] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/registro-egresos");
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setError("Error de red al cargar egresos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function onDelete(item: EgresoListItem) {
    const ok = await confirmDelete(
      `¿Eliminar el egreso «${item.descripcion}»?\nEsta acción no se puede deshacer.`,
    );
    if (!ok) return;
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/v2/registro-egresos/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo eliminar"));
        return;
      }
      if (expandido === item.id) setExpandido(null);
      await load();
    } catch {
      setError("Error de red al eliminar.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return items.filter((item) => {
      if (filtroOperacion && item.tipo_operacion !== filtroOperacion) return false;
      if (!q) return true;
      const haystack = [
        item.descripcion,
        item.tipo_producto,
        item.proveedor ?? "",
        labelTipoOperacion(item.tipo_operacion),
        item.v2_egreso_cafe_verde?.lote_interno ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, busqueda, filtroOperacion]);

  const totalArs = useMemo(
    () => filtrados.reduce((acc, i) => acc + (i.monto_total ?? 0), 0),
    [filtrados],
  );

  const mesActual = useMemo(() => {
    const now = new Date();
    return filtrados
      .filter((i) => {
        const raw = i.fecha_egreso ?? i.created_at;
        const d = new Date(raw.includes("T") ? raw : `${raw}T12:00:00`);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((acc, i) => acc + (i.monto_total ?? 0), 0);
  }, [filtrados]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
            Módulo v2
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Registro de egresos
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Libro de compras y gastos. Todo lo que cargás en el formulario aparece acá en tiempo real.
          </p>
        </div>
        <Link
          href="/dashboard/v2/registro-egresos/nuevo"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-800"
        >
          + Nuevo egreso
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Registros" value={String(filtrados.length)} sub="En la vista actual" />
        <StatCard label="Total (filtro)" value={formatMontoArs(totalArs)} sub="Suma de montos visibles" />
        <StatCard label="Este mes" value={formatMontoArs(mesActual)} sub="Según fecha del egreso" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="buscar" className="mb-1 block text-xs font-medium text-zinc-600">
            Buscar
          </label>
          <input
            id="buscar"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Descripción, proveedor, producto, lote…"
            className="w-full min-h-[44px] rounded-xl border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        </div>
        <div className="sm:w-56">
          <label htmlFor="filtro-op" className="mb-1 block text-xs font-medium text-zinc-600">
            Tipo de operación
          </label>
          <select
            id="filtro-op"
            value={filtroOperacion}
            onChange={(e) => setFiltroOperacion(e.target.value as TipoOperacion | "")}
            className="w-full min-h-[44px] rounded-xl border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value="">Todas</option>
            {TIPOS_OPERACION.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => load()}
          className="min-h-[44px] rounded-xl border border-zinc-300 px-4 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
        >
          Actualizar
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando registros…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : filtrados.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {items.length === 0
              ? "Todavía no hay egresos cargados."
              : "Ningún registro coincide con el filtro."}
          </p>
          {items.length === 0 ? (
            <Link
              href="/dashboard/v2/registro-egresos/nuevo"
              className="mt-4 inline-block text-sm font-medium text-sky-700 underline dark:text-sky-400"
            >
              Cargar el primer egreso
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Operación</th>
                  <th className="px-4 py-3 font-medium">Descripción</th>
                  <th className="px-4 py-3 font-medium">Proveedor</th>
                  <th className="px-4 py-3 font-medium text-right">Cantidad</th>
                  <th className="px-4 py-3 font-medium text-right">Monto</th>
                  <th className="px-4 py-3 font-medium text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((item) => {
                  const abierto = expandido === item.id;
                  return (
                    <Fragment key={item.id}>
                      <tr className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="px-4 py-3 whitespace-nowrap">
                          {formatFecha(item.fecha_egreso ?? item.created_at)}
                        </td>
                        <td className="px-4 py-3 text-xs leading-snug text-zinc-700 dark:text-zinc-300">
                          {labelTipoOperacion(item.tipo_operacion)}
                        </td>
                        <td className="px-4 py-3 min-w-[12rem]">
                          <span className="line-clamp-2 font-medium text-zinc-900 dark:text-zinc-100">
                            {item.descripcion}
                          </span>
                          <span className="text-xs text-zinc-500">{item.tipo_producto}</span>
                        </td>
                        <td className="px-4 py-3 max-w-[10rem] truncate text-zinc-600 dark:text-zinc-400">
                          {item.proveedor ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap text-zinc-800 dark:text-zinc-200">
                          {formatCantidad(item.cantidad, item.unidad_medida)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums whitespace-nowrap">
                          {formatMontoArs(item.monto_total)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setExpandido(abierto ? null : item.id)}
                              className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                            >
                              {abierto ? "Cerrar" : "Ver"}
                            </button>
                            <RowActions
                              deleting={deletingId === item.id}
                              onEdit={() =>
                                router.push(`/dashboard/v2/registro-egresos/${item.id}/editar`)
                              }
                              onDelete={() => void onDelete(item)}
                            />
                          </div>
                        </td>
                      </tr>
                      {abierto ? (
                        <tr key={`${item.id}-detalle`} className="border-b border-zinc-100 dark:border-zinc-800">
                          <td colSpan={7} className="p-0">
                            <DetalleRow item={item} />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="border-t border-zinc-100 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800">
            Mostrando {filtrados.length} de {items.length} registros · IDs cortos:{" "}
            {filtrados.slice(0, 3).map((i) => shortId(i.id)).join(", ")}
            {filtrados.length > 3 ? "…" : ""}
          </p>
        </div>
      )}
    </div>
  );
}
