"use client";

import { formatFecha, formatGr } from "@/lib/v2/produccion/fraccionado/format";
import type { FraccionadoListItem } from "@/lib/v2/produccion/fraccionado/list-types";
import { kgToGr } from "@/lib/v2/produccion/types";
import { confirmDelete, RowActions } from "@/components/v2/ui/RowActions";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cardClass, inputClass, sectionTitleClass } from "../registro-egresos/ui/form-styles";

type Props = {
  reloadKey?: number;
  onEdit?: (item: FraccionadoListItem) => void;
};

export function FraccionadoHistorialTable({ reloadKey = 0, onEdit }: Props) {
  const [items, setItems] = useState<FraccionadoListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/produccion/fraccionado");
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setError("Error de red al cargar fraccionados.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  async function onDelete(item: FraccionadoListItem) {
    const ok = await confirmDelete(
      `¿Eliminar el fraccionado ${item.codigo}?\nSe devolverá el packaging hecho y el café tostado al stock del tueste.`,
    );
    if (!ok) return;
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/v2/produccion/fraccionado/${item.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo eliminar"));
        return;
      }
      await load();
    } catch {
      setError("Error de red al eliminar.");
    } finally {
      setDeletingId(null);
    }
  }

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const tuesteCodigo = item.v2_tueste?.codigo ?? "";
      const productoNombre = item.v2_producto_servicio?.nombre ?? "";
      return (
        item.codigo.toLowerCase().includes(q) ||
        item.lote_interno.toLowerCase().includes(q) ||
        item.formato.toLowerCase().includes(q) ||
        item.perfil.toLowerCase().includes(q) ||
        productoNombre.toLowerCase().includes(q) ||
        tuesteCodigo.toLowerCase().includes(q)
      );
    });
  }, [items, busqueda]);

  const stats = useMemo(() => {
    const unidades = items.reduce((acc, i) => acc + i.cantidad_unidades, 0);
    const tostado = items.reduce((acc, i) => acc + i.kg_tostado_usado, 0);
    return { count: items.length, unidades, tostado: kgToGr(tostado) };
  }, [items]);

  return (
    <div className={`${cardClass} space-y-5`}>
      <div>
        <p className={sectionTitleClass}>Historial</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Café ya fraccionado
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {stats.count} registro{stats.count !== 1 ? "s" : ""} · {stats.unidades} unidad
          {stats.unidades !== 1 ? "es" : ""} · tostado usado {formatGr(stats.tostado)}
        </p>
      </div>

      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar por código, producto, lote, tueste…"
        className={inputClass}
      />

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando fraccionados…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : filtrados.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {items.length === 0
            ? "Todavía no hay fraccionados registrados."
            : "Ningún resultado con esa búsqueda."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[1180px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Tueste</th>
                <th className="px-4 py-3 font-medium">Lote / perfil</th>
                <th className="px-4 py-3 font-medium">Formato</th>
                <th className="px-4 py-3 font-medium">Peso/u (gr)</th>
                <th className="px-4 py-3 font-medium">Unidades</th>
                <th className="px-4 py-3 font-medium">Tostado (gr)</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((item) => (
                <tr key={item.id} className="border-b border-zinc-100 dark:border-zinc-800">
                  <td className="px-4 py-3 font-mono text-xs">{item.codigo}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatFecha(item.fecha_fraccionado)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {item.v2_producto_servicio?.nombre ?? "—"}
                    </p>
                    {item.v2_producto_servicio?.codigo ? (
                      <p className="text-xs text-zinc-500">{item.v2_producto_servicio.codigo}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{item.v2_tueste?.codigo ?? "—"}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.lote_interno}</p>
                    <p className="text-xs text-zinc-500">{item.perfil}</p>
                  </td>
                  <td className="px-4 py-3">{item.formato}</td>
                  <td className="px-4 py-3 tabular-nums">{formatGr(item.peso_unidad_gr)}</td>
                  <td className="px-4 py-3 tabular-nums">{item.cantidad_unidades}</td>
                  <td className="px-4 py-3 tabular-nums">{formatGr(kgToGr(item.kg_tostado_usado))}</td>
                  <td className="px-4 py-3">
                    <RowActions
                      deleting={deletingId === item.id}
                      onEdit={onEdit ? () => onEdit(item) : undefined}
                      onDelete={() => void onDelete(item)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
