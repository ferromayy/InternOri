"use client";

import { TIPOS_PRODUCTO_SERVICIO, UNIDADES_PRODUCTO } from "@/lib/v2/productos-servicios/catalogos";
import { draftToApiBody } from "@/lib/v2/productos-servicios/validate";
import { EMPTY_PRODUCTO, type ProductoServicioDraft } from "@/lib/v2/productos-servicios/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { FormField, FormSection } from "../registro-egresos/ui/FormField";
import {
  btnPrimary,
  cardClass,
  inputClass,
  sectionTitleClass,
  selectClass,
  textareaClass,
} from "../registro-egresos/ui/form-styles";
import { ListaMaterialesEditor } from "./ListaMaterialesEditor";

type Props = {
  productoId?: string;
  initialDraft?: ProductoServicioDraft;
};

export function ProductoServicioForm({ productoId, initialDraft }: Props) {
  const router = useRouter();
  const isEdit = Boolean(productoId);
  const [draft, setDraft] = useState<ProductoServicioDraft>(initialDraft ?? EMPTY_PRODUCTO);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function patch<K extends keyof ProductoServicioDraft>(key: K, val: ProductoServicioDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: val }));
    setError(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    if (!draft.tipo) {
      setError("Elegí si es producto o servicio.");
      setSubmitting(false);
      return;
    }
    if (!draft.nombre.trim()) {
      setError("El nombre es obligatorio.");
      setSubmitting(false);
      return;
    }
    if (!draft.unidad_medida) {
      setError("Elegí la unidad del producto o servicio.");
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch(
        isEdit ? `/api/v2/productos-servicios/${productoId}` : "/api/v2/productos-servicios",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftToApiBody(draft)),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "Error al guardar"));
        return;
      }
      router.push("/dashboard/v2/productos-servicios");
    } catch {
      setError("Error de red al guardar el producto.");
    } finally {
      setSubmitting(false);
    }
  }

  const tipoHint = TIPOS_PRODUCTO_SERVICIO.find((t) => t.value === draft.tipo)?.hint;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          href="/dashboard/v2/productos-servicios"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Volver a por comprar
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
          {isEdit ? "Editar registro" : "Nuevo registro"}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Producto o servicio
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {isEdit
            ? "Actualizá los datos del producto o servicio y su lista de materiales."
            : "Completá los datos del producto o servicio y armá su lista de materiales en el segundo bloque."}
        </p>
      </header>

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <div className={cardClass}>
          <div className="mb-5">
            <p className={sectionTitleClass}>Datos generales</p>
            <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Identificación
            </h2>
          </div>

          <FormSection title="Producto / servicio">
            <FormField
              label="Tipo"
              id="tipo"
              required
              hint={tipoHint}
              className="sm:col-span-2"
            >
              <select
                id="tipo"
                required
                value={draft.tipo}
                onChange={(e) => patch("tipo", e.target.value as ProductoServicioDraft["tipo"])}
                className={selectClass}
              >
                <option value="">Seleccionar…</option>
                {TIPOS_PRODUCTO_SERVICIO.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Nombre" id="nombre" required className="sm:col-span-2">
              <input
                id="nombre"
                required
                value={draft.nombre}
                onChange={(e) => patch("nombre", e.target.value)}
                placeholder="Ej: Blend House 250 g, Servicio de molienda"
                className={inputClass}
              />
            </FormField>

            <FormField label="Código / SKU" id="codigo" hint="Opcional. Código interno único.">
              <input
                id="codigo"
                value={draft.codigo}
                onChange={(e) => patch("codigo", e.target.value)}
                placeholder="Ej: BLEND-250"
                className={inputClass}
              />
            </FormField>

            <FormField label="Unidad de venta / medida" id="unidad" required>
              <select
                id="unidad"
                required
                value={draft.unidad_medida}
                onChange={(e) => patch("unidad_medida", e.target.value)}
                className={selectClass}
              >
                <option value="">Seleccionar…</option>
                {UNIDADES_PRODUCTO.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Descripción" id="descripcion" className="sm:col-span-2">
              <textarea
                id="descripcion"
                value={draft.descripcion}
                onChange={(e) => patch("descripcion", e.target.value)}
                placeholder="Breve descripción comercial o técnica"
                className={textareaClass}
              />
            </FormField>

            <FormField label="Notas" id="notas" className="sm:col-span-2">
              <textarea
                id="notas"
                value={draft.notas}
                onChange={(e) => patch("notas", e.target.value)}
                className={textareaClass}
              />
            </FormField>

            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-700">
                <input
                  type="checkbox"
                  checked={draft.activo}
                  onChange={(e) => patch("activo", e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-sky-700 focus:ring-sky-500"
                />
                <span className="text-sm text-zinc-800 dark:text-zinc-200">Activo en por comprar</span>
              </label>
            </div>
          </FormSection>
        </div>

        <ListaMaterialesEditor
          value={draft.materiales}
          onChange={(materiales) => patch("materiales", materiales)}
        />

        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
          <button type="submit" disabled={submitting} className={btnPrimary}>
            {submitting
              ? "Guardando…"
              : isEdit
                ? "Guardar cambios"
                : "Guardar producto / servicio"}
          </button>
        </div>
      </form>
    </div>
  );
}
