"use client";

import { TIPOS_OPERACION, UNIDADES_MEDIDA } from "@/lib/v2/registro-egresos/catalogos";
import type { EtapaGeneral } from "@/lib/v2/registro-egresos/types";
import { CostosGeneralesFields } from "./ui/CostosGeneralesFields";
import { FormField } from "./ui/FormField";
import { cardClass, inputClass, sectionTitleClass, selectClass } from "./ui/form-styles";

type Props = {
  value: EtapaGeneral;
  onChange: (next: EtapaGeneral) => void;
};

export function EtapaGeneralPanel({ value, onChange }: Props) {
  function patch<K extends keyof EtapaGeneral>(key: K, val: EtapaGeneral[K]) {
    onChange({ ...value, [key]: val });
  }

  const operacionHint = TIPOS_OPERACION.find((t) => t.value === value.tipoOperacion)?.hint;

  return (
    <div className={cardClass}>
      <div className="mb-5">
        <p className={sectionTitleClass}>Etapa 1</p>
        <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Identificación del egreso
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          El <strong className="font-medium text-zinc-700 dark:text-zinc-300">tipo de operación</strong> define
          qué formulario se abre. Costo, otros costos y precio del dólar se cargan una sola vez en esta etapa.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          label="Tipo de operación"
          id="tipo-operacion"
          required
          hint={operacionHint}
          className="sm:col-span-2"
        >
          <select
            id="tipo-operacion"
            value={value.tipoOperacion}
            onChange={(e) => patch("tipoOperacion", e.target.value as EtapaGeneral["tipoOperacion"])}
            className={selectClass}
          >
            <option value="">Seleccionar…</option>
            {TIPOS_OPERACION.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Descripción"
          id="descripcion"
          required
          hint="Qué se compró o contrató."
          className="sm:col-span-2"
        >
          <input
            id="descripcion"
            value={value.descripcion}
            onChange={(e) => patch("descripcion", e.target.value)}
            placeholder="Ej: Microlote washed de Huila, 2 sacos — proveedor XYZ"
            className={inputClass}
          />
        </FormField>

        <FormField label="Unidad de medida" id="unidad" required>
          <select
            id="unidad"
            value={value.unidadMedida}
            onChange={(e) => patch("unidadMedida", e.target.value)}
            className={selectClass}
          >
            <option value="">Seleccionar…</option>
            {UNIDADES_MEDIDA.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Cantidad" id="cantidad" required hint="Valor numérico mayor a cero.">
          <input
            id="cantidad"
            type="text"
            inputMode="decimal"
            value={value.cantidad}
            onChange={(e) => patch("cantidad", e.target.value)}
            placeholder="Ej: 120"
            className={inputClass}
          />
        </FormField>

        <FormField
          label="Precio del dólar"
          id="tipo-cambio"
          hint="Cotización del día. Aplica a todo el registro."
          className="sm:col-span-2"
        >
          <input
            id="tipo-cambio"
            inputMode="decimal"
            value={value.tipo_cambio_usd}
            onChange={(e) => patch("tipo_cambio_usd", e.target.value)}
            placeholder="Ej: 1250"
            className={inputClass}
          />
        </FormField>

        <CostosGeneralesFields
          value={{
            costo: value.costo,
            otros_costos: value.otros_costos,
            detalle_otros_costos: value.detalle_otros_costos,
          }}
          onChange={(costos) =>
            onChange({
              ...value,
              costo: costos.costo,
              otros_costos: costos.otros_costos,
              detalle_otros_costos: costos.detalle_otros_costos,
            })
          }
        />
      </div>
    </div>
  );
}
