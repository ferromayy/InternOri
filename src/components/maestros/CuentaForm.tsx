"use client";

import { FormAlert } from "@/components/maestros/FormAlert";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import {
  fieldClassName,
  labelClassName,
  secondaryButtonClassName,
} from "@/components/maestros/form-styles";
import { SubmitButton } from "@/components/maestros/SubmitButton";
import { type ActionState, deleteCuenta, saveCuenta } from "@/app/dashboard/maestros/actions";
import { TIPOS_CUENTA } from "@/lib/gestion/catalogos";
import Link from "next/link";
import { useActionState } from "react";

export type CuentaFormValues = {
  id?: string;
  nombre?: string;
  tipo?: string;
  moneda_id?: string;
  alias?: string | null;
  notas?: string | null;
  activo?: boolean;
};

type MonedaOption = { id: string; codigo: string; nombre: string };

export function CuentaForm({
  initial,
  monedas,
}: {
  initial?: CuentaFormValues;
  monedas: MonedaOption[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveCuenta, null);
  const isEdit = Boolean(initial?.id);
  const defaultMoneda =
    initial?.moneda_id ?? monedas.find((m) => m.codigo === "ARS")?.id ?? monedas[0]?.id ?? "";

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5">
        {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <FormAlert error={state?.error} />

        <div className="space-y-1">
          <label htmlFor="nombre" className={labelClassName}>
            Nombre
          </label>
          <input
            id="nombre"
            name="nombre"
            required
            defaultValue={initial?.nombre ?? ""}
            className={fieldClassName}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="tipo" className={labelClassName}>
              Tipo
            </label>
            <select
              id="tipo"
              name="tipo"
              required
              defaultValue={initial?.tipo ?? "efectivo"}
              className={fieldClassName}
            >
              {TIPOS_CUENTA.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="moneda_id" className={labelClassName}>
              Moneda
            </label>
            <select
              id="moneda_id"
              name="moneda_id"
              required
              defaultValue={defaultMoneda}
              className={fieldClassName}
            >
              {monedas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.codigo} — {m.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="alias" className={labelClassName}>
            Alias
          </label>
          <input id="alias" name="alias" defaultValue={initial?.alias ?? ""} className={fieldClassName} />
        </div>

        <div className="space-y-1">
          <label htmlFor="notas" className={labelClassName}>
            Notas
          </label>
          <textarea
            id="notas"
            name="notas"
            rows={3}
            defaultValue={initial?.notas ?? ""}
            className={`${fieldClassName} min-h-[96px]`}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input
            type="checkbox"
            name="activo"
            defaultChecked={initial?.activo ?? true}
            className="size-4 rounded border-zinc-300"
          />
          Activo
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <SubmitButton>{isEdit ? "Guardar cambios" : "Crear cuenta"}</SubmitButton>
          <Link href="/dashboard/maestros/cuentas" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton action={deleteCuenta} id={initial.id} label="esta cuenta" />
        </div>
      ) : null}
    </div>
  );
}
