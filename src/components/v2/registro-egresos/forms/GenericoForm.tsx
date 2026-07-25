"use client";

import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { FormEvent, useState } from "react";
import { FormField, FormSection } from "../ui/FormField";
import { AreaNegocioField } from "../ui/AreaNegocioField";
import { btnPrimary, cardClass, inputClass, sectionTitleClass, textareaClass } from "../ui/form-styles";

type Detalle = {
  fecha: string;
  medio_pago: string;
  comprobante: string;
  centro_costo: string;
  notas: string;
};

const empty: Detalle = {
  fecha: "",
  medio_pago: "",
  comprobante: "",
  centro_costo: "",
  notas: "",
};

type Props = {
  general: EtapaGeneral;
  onSubmit: (detalle: Detalle) => void;
  submitting?: boolean;
  initialDetalle?: Partial<Detalle>;
};

export function GenericoForm({ general, onSubmit, submitting, initialDetalle }: Props) {
  const [form, setForm] = useState(() => ({ ...empty, ...initialDetalle }));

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
        <p className={sectionTitleClass}>Etapa 3 · Genérico</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">Registro de egreso</h2>
        <p className="mt-1 text-sm text-zinc-500">{general.descripcion}</p>
      </div>

      <FormSection title="Datos del egreso">
        <FormField label="Fecha" id="fecha" required>
          <input
            id="fecha"
            type="date"
            required
            value={form.fecha}
            onChange={(e) => patch("fecha", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <FormField label="Medio de pago" id="medio">
          <input
            id="medio"
            value={form.medio_pago}
            onChange={(e) => patch("medio_pago", e.target.value)}
            placeholder="Transferencia, efectivo, tarjeta…"
            className={inputClass}
          />
        </FormField>
        <FormField label="Comprobante" id="comprobante">
          <input
            id="comprobante"
            value={form.comprobante}
            onChange={(e) => patch("comprobante", e.target.value)}
            className={inputClass}
          />
        </FormField>
        <AreaNegocioField
          id="centro"
          value={form.centro_costo}
          onChange={(v) => patch("centro_costo", v)}
          className="sm:col-span-2"
        />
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
          {submitting ? "Guardando…" : "Registrar egreso"}
        </button>
      </div>
    </form>
  );
}
