"use client";

import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { FormEvent, useState } from "react";
import { FormField, FormSection } from "../ui/FormField";
import { btnPrimary, cardClass, inputClass, sectionTitleClass, textareaClass } from "../ui/form-styles";

type Detalle = {
  nombre_activo: string;
  categoria: string;
  vida_util_anios: string;
  valor_residual_pct: string;
  fecha_adquisicion: string;
  numero_serie: string;
  ubicacion: string;
  proveedor: string;
  notas: string;
};

const empty: Detalle = {
  nombre_activo: "",
  categoria: "",
  vida_util_anios: "",
  valor_residual_pct: "10",
  fecha_adquisicion: "",
  numero_serie: "",
  ubicacion: "Planta",
  proveedor: "",
  notas: "",
};

type Props = {
  general: EtapaGeneral;
  onSubmit: (detalle: Detalle) => void;
  submitting?: boolean;
  initialDetalle?: Partial<Detalle>;
};

export function ActivoFijoForm({ general, onSubmit, submitting, initialDetalle }: Props) {
  const [form, setForm] = useState(() => ({
    ...empty,
    nombre_activo: general.descripcion,
    ...initialDetalle,
  }));

  function patch<K extends keyof Detalle>(key: K, val: Detalle[K]) {
    setForm((p) => ({ ...p, [key]: val }));
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        onSubmit(form);
      }}
      className={`${cardClass} space-y-6`}
    >
      <div>
        <p className={sectionTitleClass}>Etapa 3 · Activo fijo</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Alta de activo</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Cantidad: {general.cantidad} {general.unidadMedida}
        </p>
      </div>

      <FormSection title="Identificación del activo">
        <FormField label="Nombre del activo" id="nombre" required>
          <input
            id="nombre"
            required
            value={form.nombre_activo}
            onChange={(e) => patch("nombre_activo", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Categoría" id="categoria">
          <input
            id="categoria"
            value={form.categoria}
            onChange={(e) => patch("categoria", e.target.value)}
            placeholder="Maquinaria, vehículo, mobiliario…"
            className={inputClass}
          />
        </FormField>
        <FormField label="Nº de serie / patente" id="serie">
          <input
            id="serie"
            value={form.numero_serie}
            onChange={(e) => patch("numero_serie", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Ubicación" id="ubicacion">
          <input
            id="ubicacion"
            value={form.ubicacion}
            onChange={(e) => patch("ubicacion", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Fecha de adquisición" id="fecha" required>
          <input
            id="fecha"
            type="date"
            required
            value={form.fecha_adquisicion}
            onChange={(e) => patch("fecha_adquisicion", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Vida útil (años)" id="vida">
          <input
            id="vida"
            inputMode="numeric"
            value={form.vida_util_anios}
            onChange={(e) => patch("vida_util_anios", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Valor residual (%)" id="residual">
          <input
            id="residual"
            inputMode="decimal"
            value={form.valor_residual_pct}
            onChange={(e) => patch("valor_residual_pct", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Proveedor" id="proveedor" className="sm:col-span-2">
          <input
            id="proveedor"
            value={form.proveedor}
            onChange={(e) => patch("proveedor", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Notas" id="notas" className="sm:col-span-2">
          <textarea
            id="notas"
            value={form.notas}
            onChange={(e) => patch("notas", e.target.value)}
            className={textareaClass}
          />
        </FormField>
      </FormSection>

      <div className="flex justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
        <button type="submit" disabled={submitting} className={btnPrimary}>
          {submitting ? "Guardando…" : "Registrar activo"}
        </button>
      </div>
    </form>
  );
}
