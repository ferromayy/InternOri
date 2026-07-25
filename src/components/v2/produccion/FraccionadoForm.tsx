"use client";

import {
  calcKgTostadoUsadoGr,
  draftToApiBody,
} from "@/lib/v2/produccion/fraccionado/validate";
import type { FraccionadoListItem } from "@/lib/v2/produccion/fraccionado/list-types";
import {
  EMPTY_FRACCIONADO,
  type FraccionadoDraft,
  type ProductoFraccionOption,
  type TuesteDisponibleFraccion,
} from "@/lib/v2/produccion/fraccionado/types";
import Link from "next/link";
import { kgToGr } from "@/lib/v2/produccion/types";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { FormField, FormSection } from "../registro-egresos/ui/FormField";
import {
  btnPrimary,
  btnSecondary,
  cardClass,
  inputClass,
  sectionTitleClass,
  selectClass,
} from "../registro-egresos/ui/form-styles";

type Props = {
  onSaved: () => void;
  reloadKey?: number;
  editingItem?: FraccionadoListItem | null;
  onCancelEdit?: () => void;
};

function itemToDraft(item: FraccionadoListItem): FraccionadoDraft {
  return {
    tueste_id: item.tueste_id,
    producto_id: item.producto_id ?? "",
    fecha_fraccionado: item.fecha_fraccionado,
    formato: item.formato,
    peso_unidad_gr: String(item.peso_unidad_gr),
    cantidad_unidades: String(item.cantidad_unidades),
    kg_tostado_usado_gr: String(kgToGr(item.kg_tostado_usado)),
    detalle: item.notas ?? "",
  };
}

export function FraccionadoForm({
  onSaved,
  reloadKey = 0,
  editingItem = null,
  onCancelEdit,
}: Props) {
  const isEdit = Boolean(editingItem);
  const [form, setForm] = useState<FraccionadoDraft>(
    editingItem ? itemToDraft(editingItem) : EMPTY_FRACCIONADO,
  );
  const [tuestes, setTuestes] = useState<TuesteDisponibleFraccion[]>([]);
  const [productos, setProductos] = useState<ProductoFraccionOption[]>([]);
  const [loadingTuestes, setLoadingTuestes] = useState(true);
  const [loadingProductos, setLoadingProductos] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [kgManual, setKgManual] = useState(false);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);

  function loadTuestes() {
    setLoadingTuestes(true);
    setLoadWarning(null);
    fetch("/api/v2/produccion/tuestes-disponibles")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setTuestes([]);
          setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "No se pudieron cargar tuestes"));
          return;
        }
        setTuestes(Array.isArray(data.items) ? data.items : []);
        if (data.warning) setLoadWarning(data.warning);
      })
      .catch(() => {
        setTuestes([]);
        setError("Error de red al cargar tuestes.");
      })
      .finally(() => setLoadingTuestes(false));
  }

  function loadProductos() {
    setLoadingProductos(true);
    fetch("/api/v2/productos-servicios")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setProductos([]);
          return;
        }
        const items = Array.isArray(data.items) ? data.items : [];
        setProductos(
          items
            .filter((p: { tipo?: string; activo?: boolean }) => p.tipo === "producto" && p.activo !== false)
            .map((p: { id: string; nombre: string; codigo?: string | null; unidad_medida: string }) => ({
              id: p.id,
              nombre: p.nombre,
              codigo: p.codigo ?? null,
              unidad_medida: p.unidad_medida,
            })),
        );
      })
      .catch(() => setProductos([]))
      .finally(() => setLoadingProductos(false));
  }

  useEffect(() => {
    loadTuestes();
    loadProductos();
  }, [reloadKey]);

  useEffect(() => {
    if (editingItem) {
      setForm(itemToDraft(editingItem));
      setKgManual(true);
      setError(null);
      setSuccess(null);
    } else {
      setForm(EMPTY_FRACCIONADO);
      setKgManual(false);
    }
  }, [editingItem]);

  const tuestesConStock = useMemo(
    () =>
      tuestes.filter(
        (t) => t.kg_disponible > 0 || (editingItem && t.tueste_id === editingItem.tueste_id),
      ),
    [tuestes, editingItem],
  );

  const tuesteSeleccionado = useMemo(
    () => tuestes.find((t) => t.tueste_id === form.tueste_id),
    [tuestes, form.tueste_id],
  );

  const productoSeleccionado = useMemo(
    () => productos.find((p) => p.id === form.producto_id),
    [productos, form.producto_id],
  );

  function patch<K extends keyof FraccionadoDraft>(key: K, val: FraccionadoDraft[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (!kgManual && (key === "peso_unidad_gr" || key === "cantidad_unidades")) {
        next.kg_tostado_usado_gr = calcKgTostadoUsadoGr(next.peso_unidad_gr, next.cantidad_unidades);
      }
      return next;
    });
    setError(null);
    setSuccess(null);
  }

  function onProductoChange(productoId: string) {
    const producto = productos.find((p) => p.id === productoId);
    setForm((prev) => ({
      ...prev,
      producto_id: productoId,
      formato: producto ? producto.nombre : prev.formato,
    }));
    setError(null);
    setSuccess(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(
        isEdit
          ? `/api/v2/produccion/fraccionado/${editingItem!.id}`
          : "/api/v2/produccion/fraccionado",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftToApiBody(form)),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "Error al guardar"));
        return;
      }

      setForm(EMPTY_FRACCIONADO);
      setKgManual(false);
      setSuccess(
        isEdit
          ? `Fraccionado ${data.codigo ?? editingItem!.codigo} actualizado`
          : `Fraccionado ${data.codigo} registrado · ${data.cantidad_unidades} unidad(es) · ${Number(data.kg_tostado_usado_gr).toFixed(2)} g tostado`,
      );
      loadTuestes();
      onSaved();
    } catch {
      setError(
        isEdit
          ? "Error de red al actualizar el fraccionado."
          : "Error de red al registrar el fraccionado.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`${cardClass} space-y-6`}>
      <div>
        <p className={sectionTitleClass}>{isEdit ? "Edición" : "Registro"}</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          {isEdit ? `Editar fraccionado ${editingItem!.codigo}` : "Nuevo fraccionado"}
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Empaquetá café tostado desde un tueste y vinculalo a un producto del catálogo Por comprar.
        </p>
      </div>

      <FormSection title="Fraccionado">
        <FormField label="Tueste de origen" id="tueste-id" required className="sm:col-span-2">
          <select
            id="tueste-id"
            value={form.tueste_id}
            onChange={(e) => patch("tueste_id", e.target.value)}
            disabled={loadingTuestes}
            className={selectClass}
          >
            <option value="">
              {loadingTuestes ? "Cargando tuestes…" : "Seleccionar tueste…"}
            </option>
            {tuestes.map((t) => (
              <option
                key={t.tueste_id}
                value={t.tueste_id}
                disabled={t.kg_disponible <= 0 && t.tueste_id !== form.tueste_id}
              >
                {t.codigo} — {t.lote_interno} · {t.perfil} ({kgToGr(t.kg_disponible).toFixed(0)} g disp.)
              </option>
            ))}
          </select>
        </FormField>

        {tuesteSeleccionado ? (
          <p className="sm:col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
            Tostado total {kgToGr(tuesteSeleccionado.kg_tostado_salida).toFixed(0)} g · ya fraccionado{" "}
            {kgToGr(tuesteSeleccionado.kg_fraccionado_acumulado).toFixed(0)} g · fecha tueste{" "}
            {tuesteSeleccionado.fecha_tueste}
          </p>
        ) : null}

        {!loadingTuestes && tuestes.length === 0 ? (
          <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">
            No hay tuestes registrados. Registrá uno en la pestaña Tueste.
          </p>
        ) : null}
        {!loadingTuestes && tuestes.length > 0 && tuestesConStock.length === 0 ? (
          <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">
            Hay tuestes registrados pero ninguno tiene tostado disponible para fraccionar.
          </p>
        ) : null}
        {loadWarning ? (
          <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">{loadWarning}</p>
        ) : null}

        <FormField label="Producto" id="producto-id" required className="sm:col-span-2">
          <select
            id="producto-id"
            value={form.producto_id}
            onChange={(e) => onProductoChange(e.target.value)}
            disabled={loadingProductos}
            className={selectClass}
          >
            <option value="">
              {loadingProductos ? "Cargando productos…" : "Seleccionar producto…"}
            </option>
            {productos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
                {p.codigo ? ` (${p.codigo})` : ""} · {p.unidad_medida}
              </option>
            ))}
          </select>
        </FormField>

        {productoSeleccionado ? (
          <p className="sm:col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
            Unidad de medida del producto: {productoSeleccionado.unidad_medida}
          </p>
        ) : null}

        {!loadingProductos && productos.length === 0 ? (
          <p className="sm:col-span-2 text-xs text-amber-700 dark:text-amber-400">
            No hay productos activos en Por comprar.{" "}
            <Link href="/dashboard/v2/productos-servicios/nuevo" className="font-medium underline">
              Crear producto
            </Link>
          </p>
        ) : null}

        <FormField label="Fecha de fraccionado" id="fecha-fraccionado" required>
          <input
            id="fecha-fraccionado"
            type="date"
            value={form.fecha_fraccionado}
            onChange={(e) => patch("fecha_fraccionado", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Formato / presentación" id="formato" required hint="Se completa con el nombre del producto; podés ajustarlo.">
          <input
            id="formato"
            value={form.formato}
            onChange={(e) => patch("formato", e.target.value)}
            placeholder="Ej: Bolsa 250 g, Doypack 1 kg"
            className={inputClass}
          />
        </FormField>

        <FormField label="Peso por unidad (gr)" id="peso-unidad" required>
          <input
            id="peso-unidad"
            type="number"
            min="0.01"
            step="0.01"
            value={form.peso_unidad_gr}
            onChange={(e) => patch("peso_unidad_gr", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField label="Cantidad de unidades" id="cantidad-unidades" required>
          <input
            id="cantidad-unidades"
            type="number"
            min="1"
            step="1"
            value={form.cantidad_unidades}
            onChange={(e) => patch("cantidad_unidades", e.target.value)}
            className={inputClass}
          />
        </FormField>

        <FormField
          label="Kg tostado usado (gr)"
          id="kg-tostado-usado"
          required
          hint="Se calcula automático (peso × unidades). Editá si hubo merma al fraccionar."
          className="sm:col-span-2"
        >
          <input
            id="kg-tostado-usado"
            type="number"
            min="0.01"
            step="0.01"
            value={form.kg_tostado_usado_gr}
            onChange={(e) => {
              setKgManual(true);
              setForm((prev) => ({ ...prev, kg_tostado_usado_gr: e.target.value }));
              setError(null);
              setSuccess(null);
            }}
            className={inputClass}
          />
        </FormField>

        <FormField label="Detalle (opcional)" id="detalle" className="sm:col-span-2">
          <input
            id="detalle"
            value={form.detalle}
            onChange={(e) => patch("detalle", e.target.value)}
            placeholder="Operario, línea, observaciones…"
            className={inputClass}
          />
        </FormField>
      </FormSection>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
          {success}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2 border-t border-zinc-200 pt-5 dark:border-zinc-800">
        {isEdit && onCancelEdit ? (
          <button type="button" onClick={onCancelEdit} className={btnSecondary}>
            Cancelar
          </button>
        ) : null}
        <button
          type="submit"
          disabled={
            submitting ||
            loadingTuestes ||
            loadingProductos ||
            (!isEdit && (tuestesConStock.length === 0 || productos.length === 0)) ||
            (isEdit && productos.length === 0)
          }
          className={btnPrimary}
        >
          {submitting ? "Guardando…" : isEdit ? "Guardar cambios" : "Registrar fraccionado"}
        </button>
      </div>
    </form>
  );
}
