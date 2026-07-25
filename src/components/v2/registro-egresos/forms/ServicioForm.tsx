"use client";

import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { FormEvent, useState } from "react";
import { FormField, FormSection } from "../ui/FormField";
import { AreaNegocioField } from "../ui/AreaNegocioField";
import { btnPrimary, cardClass, inputClass, sectionTitleClass, textareaClass } from "../ui/form-styles";

type Detalle = {
  prestador: string;
  periodo_desde: string;
  periodo_hasta: string;
  numero_factura: string;
  centro_costo: string;
  descripcion_servicio: string;
  notas: string;
};

const empty: Detalle = {
  prestador: "",
  periodo_desde: "",
  periodo_hasta: "",
  numero_factura: "",
  centro_costo: "",
  descripcion_servicio: "",
  notas: "",
};

type Props = {
  general: EtapaGeneral;
  onSubmit: (detalle: Detalle) => void;
  submitting?: boolean;
  initialDetalle?: Partial<Detalle>;
};

export function ServicioForm({ general, onSubmit, submitting, initialDetalle }: Props) {
  const [form, setForm] = useState(() => ({
    ...empty,
    descripcion_servicio: general.descripcion,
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
        <p className={sectionTitleClass}>Etapa 3 · Servicio</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Servicio contratado</h2>
        <p className="mt-1 text-sm text-zinc-500">
          {general.cantidad} {general.unidadMedida}
        </p>
      </div>

      <FormSection title="Contratación">
        <FormField label="Prestador" id="prestador" required>
          <input
            id="prestador"
            required
            value={form.prestador}
            onChange={(e) => patch("prestador", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <AreaNegocioField
          id="centro"
          value={form.centro_costo}
          onChange={(v) => patch("centro_costo", v)}
        />
        <FormField label="Descripción del servicio" id="desc" className="sm:col-span-2">
          <textarea
            id="desc"
            value={form.descripcion_servicio}
            onChange={(e) => patch("descripcion_servicio", e.target.value)}
            className={textareaClass}
          />
        </FormField>
        <FormField label="Período desde" id="desde">
          <input
            id="desde"
            type="date"
            value={form.periodo_desde}
            onChange={(e) => patch("periodo_desde", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Período hasta" id="hasta">
          <input
            id="hasta"
            type="date"
            value={form.periodo_hasta}
            onChange={(e) => patch("periodo_hasta", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Nº factura" id="factura">
          <input
            id="factura"
            value={form.numero_factura}
            onChange={(e) => patch("numero_factura", e.target.value)}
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
          {submitting ? "Guardando…" : "Registrar servicio"}
        </button>
      </div>
    </form>
  );
}
