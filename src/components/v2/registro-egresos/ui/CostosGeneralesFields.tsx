"use client";

import { FormField } from "./FormField";
import { inputClass, textareaClass } from "./form-styles";

export type CostosGeneralesValue = {
  costo: string;
  otros_costos: string;
  detalle_otros_costos: string;
};

type Props = {
  value: CostosGeneralesValue;
  onChange: (next: CostosGeneralesValue) => void;
};

export function CostosGeneralesFields({ value, onChange }: Props) {
  function patch<K extends keyof CostosGeneralesValue>(key: K, val: CostosGeneralesValue[K]) {
    onChange({ ...value, [key]: val });
  }

  return (
    <>
      <FormField
        label="Costo (ARS)"
        id="costo"
        hint="Monto principal del egreso. Podés cargar 0 si no aplica."
      >
        <input
          id="costo"
          inputMode="decimal"
          value={value.costo}
          onChange={(e) => patch("costo", e.target.value)}
          placeholder="0,00"
          className={inputClass}
        />
      </FormField>

      <FormField
        label="Otros costos (ARS)"
        id="otros-costos"
        hint="Flete, percepciones u otros gastos asociados."
      >
        <input
          id="otros-costos"
          inputMode="decimal"
          value={value.otros_costos}
          onChange={(e) => patch("otros_costos", e.target.value)}
          placeholder="0,00"
          className={inputClass}
        />
      </FormField>

      <FormField
        label="Detalle otros costos"
        id="detalle-otros-costos"
        hint="Opcional. Ej: flete CABA, IVA no recuperable, comisión."
        className="sm:col-span-2"
      >
        <textarea
          id="detalle-otros-costos"
          value={value.detalle_otros_costos}
          onChange={(e) => patch("detalle_otros_costos", e.target.value)}
          placeholder="Desglosá los otros costos si aplica"
          className={textareaClass}
        />
      </FormField>
    </>
  );
}
