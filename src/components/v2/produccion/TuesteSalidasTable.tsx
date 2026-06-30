"use client";

import { formatFecha, formatGr } from "@/lib/v2/produccion/fraccionado/format";
import { kgToGr } from "@/lib/v2/produccion/types";
import { useCallback, useEffect, useState } from "react";
import { cardClass, sectionTitleClass } from "../registro-egresos/ui/form-styles";

type TuesteSalidaItem = {
  id: string;
  codigo: string;
  fecha_fraccionado: string;
  kg_tostado_usado: number;
  lote_interno: string;
  perfil: string;
  created_at: string;
  v2_tueste?: { codigo: string } | null;
  v2_producto_servicio?: { nombre: string; codigo: string | null } | null;
};

export function TuesteSalidasTable({ reloadKey = 0 }: { reloadKey?: number }) {
  const [items, setItems] = useState<TuesteSalidaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v2/produccion/tueste-salidas");
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo cargar"));
        setItems([]);
        return;
      }
      setItems(data.items ?? []);
    } catch {
      setError("Error de red al cargar salidas.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  return (
    <div className={`${cardClass} space-y-4`}>
      <div>
        <p className={sectionTitleClass}>Salidas</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Registro de salidas
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Café tostado que salió del stock de tueste al fraccionar.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando salidas…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Todavía no hay salidas registradas. Se generan al fraccionar en la pestaña Fraccionado.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tueste</th>
                <th className="px-4 py-3 font-medium">Fraccionado</th>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Cantidad (g)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                    {formatFecha(item.fecha_fraccionado)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">
                      {item.v2_tueste?.codigo ?? "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {item.lote_interno} · {item.perfil}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{item.codigo}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">
                      {item.v2_producto_servicio?.nombre ?? "—"}
                    </p>
                    {item.v2_producto_servicio?.codigo ? (
                      <p className="text-xs text-zinc-500">{item.v2_producto_servicio.codigo}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatGr(kgToGr(Number(item.kg_tostado_usado)))}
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
