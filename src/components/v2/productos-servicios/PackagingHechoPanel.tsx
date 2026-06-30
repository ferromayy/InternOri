"use client";

import { formatFecha, labelTipoProductoServicio } from "@/lib/v2/productos-servicios/format";
import type { ProductoServicioListItem } from "@/lib/v2/productos-servicios/list-types";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PRODUCTOS_SERVICIOS_SUBNAV } from "./subnav";
import { btnPrimary, cardClass, inputClass } from "../registro-egresos/ui/form-styles";

type FormatoDisponible = {
  formato: string;
  formato_packaging_id: string | null;
  cantidad_sistema: number;
};

type LineaHecho = {
  id: string;
  formato: string;
  cantidad: number;
  v2_formato_packaging?: { id: string; nombre: string } | null;
};

type SalidaPackaging = {
  id: string;
  formato: string;
  cantidad: number;
  created_at: string;
  v2_fraccionado?: { codigo: string; fecha_fraccionado: string } | null;
};

function totalPackagingHecho(item: ProductoServicioListItem): number {
  return (item.v2_producto_packaging_hecho ?? []).reduce((sum, l) => sum + Number(l.cantidad), 0);
}

export function PackagingHechoPanel() {
  const [items, setItems] = useState<ProductoServicioListItem[]>([]);
  const [formatos, setFormatos] = useState<FormatoDisponible[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [lineas, setLineas] = useState<LineaHecho[]>([]);
  const [salidas, setSalidas] = useState<SalidaPackaging[]>([]);
  const [sumar, setSumar] = useState<Record<string, string>>({});
  const [loadingDetalle, setLoadingDetalle] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, fmtRes] = await Promise.all([
        fetch("/api/v2/productos-servicios"),
        fetch("/api/v2/packaging-hecho/disponible"),
      ]);
      const prodData = await prodRes.json();
      const fmtData = await fmtRes.json();

      if (!prodRes.ok) {
        setError(prodData.hint ? `${prodData.error}. ${prodData.hint}` : (prodData.error ?? "Error"));
        return;
      }
      if (!fmtRes.ok) {
        setError(fmtData.hint ? `${fmtData.error}. ${fmtData.hint}` : (fmtData.error ?? "Error"));
        return;
      }

      setItems(prodData.items ?? []);
      setFormatos(fmtData.formatos ?? []);
    } catch {
      setError("Error de red al cargar.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selected = useMemo(() => items.find((i) => i.id === selectedId), [items, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setLineas([]);
      setSalidas([]);
      setSumar({});
      return;
    }

    setLoadingDetalle(true);
    setSaveError(null);
    setSuccess(null);
    fetch(`/api/v2/productos-servicios/${selectedId}/packaging-hecho`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setSaveError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "Error al cargar"));
          setLineas([]);
          setSalidas([]);
          return;
        }
        setLineas(data.lineas ?? []);
        setSalidas(data.salidas ?? []);
      })
      .catch(() => {
        setSaveError("Error de red al cargar detalle.");
        setLineas([]);
        setSalidas([]);
      })
      .finally(() => setLoadingDetalle(false));
  }, [selectedId]);

  const cantidadAsignada = useCallback(
    (formato: string) => {
      const line = lineas.find((l) => l.formato.toLowerCase() === formato.toLowerCase());
      return line ? Number(line.cantidad) : 0;
    },
    [lineas],
  );

  async function onSumar() {
    if (!selectedId) return;

    const incrementos = formatos
      .map((f) => {
        const raw = sumar[f.formato]?.trim();
        if (!raw) return null;
        const cantidad = Number(raw.replace(",", "."));
        if (!Number.isFinite(cantidad) || cantidad <= 0) return null;
        return { formato: f.formato, cantidad };
      })
      .filter((x): x is { formato: string; cantidad: number } => x !== null);

    if (incrementos.length === 0) {
      setSaveError("Ingresá al menos una cantidad a sumar.");
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/v2/productos-servicios/${selectedId}/packaging-hecho`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ incrementos }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudo guardar"));
        return;
      }
      setSuccess("Cantidades sumadas.");
      setSumar({});
      void load();
      const det = await fetch(`/api/v2/productos-servicios/${selectedId}/packaging-hecho`);
      const detData = await det.json();
      if (det.ok) {
        setLineas(detData.lineas ?? []);
        setSalidas(detData.salidas ?? []);
      }
    } catch {
      setSaveError("Error de red al guardar.");
    } finally {
      setSaving(false);
    }
  }

  const formatosConStock = formatos.filter((f) => f.cantidad_sistema > 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <Link
          href="/dashboard/v2"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Inicio v2
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
          Por comprar
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Packaging hecho</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Elegí un producto del catálogo y sumá cantidades de packaging hecho según los formatos
          existentes en el sistema (compras registradas en el libro de egresos).
        </p>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-zinc-200 pb-1 dark:border-zinc-800">
        {PRODUCTOS_SERVICIOS_SUBNAV.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`rounded-t-lg px-4 py-2 text-sm font-medium transition-colors ${
              link.href === "/dashboard/v2/productos-servicios/packaging-hecho"
                ? "bg-sky-700 text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
            }`}
          >
            {link.label}
          </Link>
        ))}
      </nav>

      {loading ? (
        <p className="text-sm text-zinc-500">Cargando…</p>
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : items.length === 0 ? (
        <p className={`${cardClass} text-center text-sm text-zinc-500`}>
          No hay productos en el catálogo.{" "}
          <Link href="/dashboard/v2/productos-servicios/nuevo" className="font-medium underline">
            Crear uno
          </Link>
        </p>
      ) : formatosConStock.length === 0 ? (
        <p className={`${cardClass} text-sm text-zinc-500`}>
          Todavía no hay packaging hecho en el sistema. Registrá compras de packaging en el{" "}
          <Link href="/dashboard/v2/registro-egresos/nuevo" className="font-medium text-sky-700 underline">
            libro de egresos
          </Link>
          .
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(220px,280px)_1fr]">
          <div className={`${cardClass} space-y-2`}>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Productos</p>
            <ul className="max-h-[480px] space-y-1 overflow-y-auto">
              {items.map((item) => {
                const total = totalPackagingHecho(item);
                const active = item.id === selectedId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                        active
                          ? "bg-sky-700 text-white"
                          : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      <p className="font-medium">{item.nombre}</p>
                      <p className={`mt-0.5 text-xs ${active ? "text-sky-100" : "text-zinc-500"}`}>
                        {labelTipoProductoServicio(item.tipo)} · {total} u. packaging hecho
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="space-y-4">
            {!selected ? (
              <p className={`${cardClass} text-sm text-zinc-500`}>
                Elegí un producto para sumar cantidades de packaging hecho.
              </p>
            ) : loadingDetalle ? (
              <p className="text-sm text-zinc-500">Cargando…</p>
            ) : (
              <>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{selected.nombre}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {labelTipoProductoServicio(selected.tipo)}
                    {selected.codigo ? ` · ${selected.codigo}` : ""}
                  </p>
                </div>

                <div className={`${cardClass} overflow-hidden p-0`}>
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
                      <tr>
                        <th className="px-4 py-3 font-medium">Formato</th>
                        <th className="px-4 py-3 font-medium">En sistema</th>
                        <th className="px-4 py-3 font-medium">En producto</th>
                        <th className="px-4 py-3 font-medium">Sumar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {formatosConStock.map((f) => (
                        <tr
                          key={f.formato}
                          className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                        >
                          <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                            {f.formato}
                          </td>
                          <td className="px-4 py-3 tabular-nums text-zinc-600 dark:text-zinc-400">
                            {f.cantidad_sistema}
                          </td>
                          <td className="px-4 py-3 tabular-nums font-medium">
                            <span
                              className={
                                cantidadAsignada(f.formato) < 0
                                  ? "text-red-700 dark:text-red-400"
                                  : undefined
                              }
                            >
                              {cantidadAsignada(f.formato)}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={sumar[f.formato] ?? ""}
                              onChange={(e) =>
                                setSumar((prev) => ({ ...prev, [f.formato]: e.target.value }))
                              }
                              placeholder="0"
                              className={`${inputClass} max-w-[100px]`}
                              aria-label={`Sumar ${f.formato}`}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                    Registro de salidas
                  </p>
                  <div className={`${cardClass} overflow-hidden p-0`}>
                    {salidas.length === 0 ? (
                      <p className="px-4 py-6 text-center text-sm text-zinc-500">
                        Todavía no hay salidas registradas. Se generan al fraccionar.
                      </p>
                    ) : (
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/50">
                          <tr>
                            <th className="px-4 py-3 font-medium">Fecha</th>
                            <th className="px-4 py-3 font-medium">Fraccionado</th>
                            <th className="px-4 py-3 font-medium">Formato</th>
                            <th className="px-4 py-3 font-medium">Cantidad</th>
                          </tr>
                        </thead>
                        <tbody>
                          {salidas.map((s) => (
                            <tr
                              key={s.id}
                              className="border-b border-zinc-100 last:border-0 dark:border-zinc-800"
                            >
                              <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                                {formatFecha(
                                  s.v2_fraccionado?.fecha_fraccionado ?? s.created_at,
                                )}
                              </td>
                              <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                                {s.v2_fraccionado?.codigo ?? "—"}
                              </td>
                              <td className="px-4 py-3">{s.formato}</td>
                              <td className="px-4 py-3 tabular-nums">{Number(s.cantidad)} u.</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {saveError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                    {saveError}
                  </p>
                ) : null}
                {success ? (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
                    {success}
                  </p>
                ) : null}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void onSumar()}
                    className={btnPrimary}
                  >
                    {saving ? "Guardando…" : "Sumar cantidades"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
