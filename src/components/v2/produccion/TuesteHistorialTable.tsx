"use client";

import { formatFecha, formatGr, formatPctMerma, formatTemperatura } from "@/lib/v2/produccion/format";
import type { TuesteListItem } from "@/lib/v2/produccion/list-types";
import { kgToGr } from "@/lib/v2/produccion/types";
import { confirmDelete, RowActions } from "@/components/v2/ui/RowActions";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TuesteAlogCell } from "./TuesteAlogCell";
import { cardClass, inputClass, sectionTitleClass } from "../registro-egresos/ui/form-styles";

function cafeMeta(item: TuesteListItem) {
  const cv = item.v2_egreso?.v2_egreso_cafe_verde;
  if (!cv || Array.isArray(cv)) return null;
  return cv;
}

function alogFiles(item: TuesteListItem) {
  const raw = item.v2_tueste_alog;
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [raw];
  return list.filter((f): f is { id: string; filename: string; created_at: string } =>
    Boolean(f?.id && f?.filename),
  );
}

type Props = {
  reloadKey?: number;
  onEdit?: (item: TuesteListItem) => void;
};

export function TuesteHistorialTable({ reloadKey = 0, onEdit }: Props) {
  const [items, setItems] = useState<TuesteListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/produccion/tueste");
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setError("Error de red al cargar tuestes.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  async function onDelete(item: TuesteListItem) {
    const ok = await confirmDelete(
      `¿Eliminar el tueste ${item.codigo}?\nSolo se puede si no tiene fraccionados.`,
    );
    if (!ok) return;
    setDeletingId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/v2/produccion/tueste/${item.id}`, { method: "DELETE" });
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
      const cv = cafeMeta(item);
      return (
        item.codigo.toLowerCase().includes(q) ||
        item.lote_interno.toLowerCase().includes(q) ||
        item.perfil.toLowerCase().includes(q) ||
        (cv?.variedad?.toLowerCase().includes(q) ?? false) ||
        (cv?.origen?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, busqueda]);

  const stats = useMemo(() => {
    const verde = items.reduce((acc, i) => acc + i.kg_verde_entrada, 0);
    const tostado = items.reduce((acc, i) => acc + i.kg_tostado_salida, 0);
    const merma = items.reduce((acc, i) => acc + i.merma_kg, 0);
    const actual = items.reduce(
      (acc, i) => acc + (i.kg_tostado_actual ?? i.kg_tostado_salida),
      0,
    );
    return {
      count: items.length,
      verde: kgToGr(verde),
      tostado: kgToGr(tostado),
      merma: kgToGr(merma),
      actual: kgToGr(actual),
    };
  }, [items]);

  return (
    <div className={`${cardClass} space-y-5`}>
      <div>
        <p className={sectionTitleClass}>Historial</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Café ya tostado
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {stats.count} tueste{stats.count !== 1 ? "s" : ""} · verde {formatGr(stats.verde)} · tostado{" "}
          {formatGr(stats.tostado)} · merma {formatGr(stats.merma)} · actual {formatGr(stats.actual)}
        </p>
      </div>

      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar por código, lote, perfil, origen…"
        className={inputClass}
      />

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando tuestes…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : filtrados.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {items.length === 0
            ? "Todavía no hay tuestes registrados."
            : "Ningún resultado con esa búsqueda."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[1080px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Lote</th>
                <th className="px-4 py-3 font-medium">Perfil</th>
                <th className="px-4 py-3 font-medium">Temp.</th>
                <th className="px-4 py-3 font-medium">Verde (gr)</th>
                <th className="px-4 py-3 font-medium">Tostado (gr)</th>
                <th className="px-4 py-3 font-medium">Merma</th>
                <th className="px-4 py-3 font-medium">Actual (gr)</th>
                <th className="px-4 py-3 font-medium">Archivos</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((item) => {
                const cv = cafeMeta(item);
                const actualGr = kgToGr(item.kg_tostado_actual ?? item.kg_tostado_salida);
                return (
                  <tr
                    key={item.id}
                    className="border-b border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-4 py-3 font-mono text-xs">{item.codigo}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatFecha(item.fecha_tueste)}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.lote_interno}</p>
                      {cv ? (
                        <p className="text-xs text-zinc-500">
                          {cv.variedad} · {cv.origen}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.perfil}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{formatTemperatura(item.temperatura_dia)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatGr(kgToGr(item.kg_verde_entrada))}</td>
                    <td className="px-4 py-3 tabular-nums">{formatGr(kgToGr(item.kg_tostado_salida))}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatGr(kgToGr(item.merma_kg))}
                      <span className="ml-1 text-xs text-zinc-500">
                        ({formatPctMerma(item.kg_verde_entrada, item.merma_kg)})
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium">
                      <span
                        className={
                          actualGr <= 0
                            ? "text-zinc-400 dark:text-zinc-500"
                            : "text-zinc-900 dark:text-zinc-100"
                        }
                      >
                        {formatGr(actualGr)}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <TuesteAlogCell
                        tuesteId={item.id}
                        files={alogFiles(item)}
                        onChanged={load}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <RowActions
                        deleting={deletingId === item.id}
                        onEdit={onEdit ? () => onEdit(item) : undefined}
                        onDelete={() => void onDelete(item)}
                      />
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
