"use client";

import {
  formatCantidad,
  formatFecha,
  labelTipoProductoServicio,
  shortId,
} from "@/lib/v2/productos-servicios/format";
import type { ProductoServicioListItem } from "@/lib/v2/productos-servicios/list-types";
import { TIPOS_PRODUCTO_SERVICIO } from "@/lib/v2/productos-servicios/catalogos";
import { confirmDelete, RowActions } from "@/components/v2/ui/RowActions";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { PRODUCTOS_SERVICIOS_SUBNAV } from "./subnav";

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">{value}</p>
      {sub ? <p className="mt-1 text-xs text-zinc-500">{sub}</p> : null}
    </div>
  );
}

function MaterialesDetalle({ item }: { item: ProductoServicioListItem }) {
  const materiales = item.v2_producto_material ?? [];

  if (materiales.length === 0) {
    return (
      <p className="text-sm text-zinc-500">Sin lista de materiales cargada.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-700">
            <th className="pb-2 pr-3 font-medium">#</th>
            <th className="pb-2 pr-3 font-medium">Material</th>
            <th className="pb-2 pr-3 font-medium">Cantidad</th>
            <th className="pb-2 font-medium">Notas</th>
          </tr>
        </thead>
        <tbody>
          {materiales.map((line, index) => (
            <tr key={line.id} className="border-b border-zinc-100 dark:border-zinc-800">
              <td className="py-2 pr-3 text-zinc-500">{index + 1}</td>
              <td className="py-2 pr-3 font-medium text-zinc-900 dark:text-zinc-100">
                {line.v2_insumo_materia_prima?.nombre ?? line.material}
                {line.insumo_id ? (
                  <span className="ml-1 text-xs font-normal text-emerald-700 dark:text-emerald-400">
                    · por comprar
                  </span>
                ) : null}
              </td>
              <td className="py-2 pr-3 tabular-nums">{formatCantidad(line.cantidad, line.unidad)}</td>
              <td className="py-2 text-zinc-600 dark:text-zinc-400">{line.notas ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProductosServiciosPanel() {
  const router = useRouter();
  const [items, setItems] = useState<ProductoServicioListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"" | "producto" | "servicio">("");
  const [expandido, setExpandido] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/productos-servicios");
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setError("Error de red al cargar la lista.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onDelete(item: ProductoServicioListItem) {
    const ok = await confirmDelete(
      `¿Eliminar «${item.nombre}»?\nSe borrarán también su lista de materiales y el packaging hecho asociado.\nSi tiene fraccionados, no se podrá eliminar.`,
    );
    if (!ok) return;
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/v2/productos-servicios/${item.id}`, { method: "DELETE" });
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
      if (filtroTipo && item.tipo !== filtroTipo) return false;
      if (!q) return true;
      return (
        item.nombre.toLowerCase().includes(q) ||
        (item.codigo?.toLowerCase().includes(q) ?? false) ||
        (item.descripcion?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, busqueda, filtroTipo]);

  const stats = useMemo(() => {
    const productos = items.filter((i) => i.tipo === "producto").length;
    const servicios = items.filter((i) => i.tipo === "servicio").length;
    const conBom = items.filter((i) => (i.v2_producto_material?.length ?? 0) > 0).length;
    return { total: items.length, productos, servicios, conBom };
  }, [items]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/dashboard/v2"
            className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
          >
            ← Inicio v2
          </Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
            Por comprar
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            Productos y servicios
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Listado por comprar: productos y servicios con su lista de materiales (BOM).
          </p>
        </div>
        <Link
          href="/dashboard/v2/productos-servicios/nuevo"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
        >
          + Nuevo producto / servicio
        </Link>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-zinc-200 pb-1 dark:border-zinc-800">
        {PRODUCTOS_SERVICIOS_SUBNAV.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-t-lg px-4 py-2 text-sm font-medium transition-colors ${
              link.href === "/dashboard/v2/productos-servicios"
                ? "bg-sky-700 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total" value={String(stats.total)} />
        <StatCard label="Productos" value={String(stats.productos)} />
        <StatCard label="Servicios" value={String(stats.servicios)} />
        <StatCard label="Con materiales" value={String(stats.conBom)} sub="Tienen BOM definida" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre, código o descripción…"
          className="min-h-[44px] flex-1 rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        />
        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value as typeof filtroTipo)}
          className="min-h-[44px] rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="">Todos los tipos</option>
          {TIPOS_PRODUCTO_SERVICIO.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando listado…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : filtrados.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {items.length === 0
            ? "Todavía no hay productos ni servicios. Creá el primero con el botón de arriba."
            : "Ningún resultado con esos filtros."}
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Tipo</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Código</th>
                <th className="px-4 py-3 font-medium">Materiales</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Alta</th>
                <th className="px-4 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((item) => {
                const abierto = expandido === item.id;
                const count = item.v2_producto_material?.length ?? 0;
                return (
                  <Fragment key={item.id}>
                    <tr className="border-b border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-950/50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900 dark:text-zinc-50">{item.nombre}</p>
                        <p className="mt-0.5 text-xs text-zinc-500 sm:hidden">
                          {labelTipoProductoServicio(item.tipo)}
                          {item.codigo ? ` · ${item.codigo}` : ""}
                        </p>
                      </td>
                      <td className="hidden px-4 py-3 sm:table-cell">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            item.tipo === "producto"
                              ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                              : "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200"
                          }`}
                        >
                          {labelTipoProductoServicio(item.tipo)}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-zinc-600 md:table-cell dark:text-zinc-400">
                        {item.codigo ?? "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-zinc-700 dark:text-zinc-300">
                        {count} {count === 1 ? "línea" : "líneas"}
                      </td>
                      <td className="hidden px-4 py-3 text-zinc-600 lg:table-cell dark:text-zinc-400">
                        {formatFecha(item.created_at)}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <RowActions
                          deleting={deletingId === item.id}
                          onEdit={() =>
                            router.push(`/dashboard/v2/productos-servicios/${item.id}/editar`)
                          }
                          onDelete={() => void onDelete(item)}
                          editLabel="Editar"
                          deleteLabel="Eliminar"
                        />
                        <button
                          type="button"
                          onClick={() => setExpandido(abierto ? null : item.id)}
                          className="mt-1 w-full rounded-lg px-2 py-1 text-right text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          {abierto ? "Ocultar" : "Ver"}
                        </button>
                      </td>
                    </tr>
                    {abierto ? (
                      <tr className="border-b border-zinc-100 dark:border-zinc-800">
                        <td colSpan={6} className="bg-zinc-50/80 px-4 py-4 dark:bg-zinc-950/50">
                          <div className="space-y-4 text-sm">
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              <p>
                                <span className="text-zinc-500">Unidad:</span> {item.unidad_medida}
                              </p>
                              <p>
                                <span className="text-zinc-500">Estado:</span>{" "}
                                {item.activo ? "Activo" : "Inactivo"}
                              </p>
                              <p>
                                <span className="text-zinc-500">ID:</span>{" "}
                                <code className="rounded bg-zinc-200 px-1 text-xs dark:bg-zinc-800">
                                  {shortId(item.id)}
                                </code>
                              </p>
                              {item.descripcion ? (
                                <p className="sm:col-span-2 lg:col-span-3">
                                  <span className="text-zinc-500">Descripción:</span> {item.descripcion}
                                </p>
                              ) : null}
                            </div>
                            <div>
                              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                                Lista de materiales
                              </p>
                              <MaterialesDetalle item={item} />
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
