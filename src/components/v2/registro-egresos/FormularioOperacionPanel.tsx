"use client";

import { FORMULARIO_LABELS, type Clasificacion } from "@/lib/v2/registro-egresos/types";
import { cardClass, sectionTitleClass } from "./ui/form-styles";

type Props = {
  clasificacion: Clasificacion;
};

export function FormularioOperacionPanel({ clasificacion }: Props) {
  return (
    <div className={`${cardClass} border-sky-200 bg-sky-50/50 dark:border-sky-900 dark:bg-sky-950/20`}>
      <p className={sectionTitleClass}>Formulario según operación</p>
      <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {FORMULARIO_LABELS[clasificacion.formulario]}
      </h2>
      <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
        Tipo de operación: <span className="font-medium text-zinc-900 dark:text-zinc-100">{clasificacion.operacionLabel}</span>
      </p>
    </div>
  );
}
