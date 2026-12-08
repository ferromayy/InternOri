"use client";

import { FormAlert } from "@/components/maestros/FormAlert";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import {
  fieldClassName,
  labelClassName,
  secondaryButtonClassName,
} from "@/components/maestros/form-styles";
import { SubmitButton } from "@/components/maestros/SubmitButton";
import {
  type ActionState,
  deleteElemento,
  saveElemento,
} from "@/app/dashboard/maestros/actions";
import { TIPOS_ELEMENTO } from "@/lib/gestion/catalogos";
import Link from "next/link";
import { useActionState } from "react";

export type ElementoFormValues = {
  id?: string;
  nombre?: string;
  descripcion?: string | null;
  tipo_elemento?: string;
  unidad_medida_id?: string | null;
  codigo?: string | null;
  stock_minimo?: number | null;
  activo?: boolean;
};

type UnidadOption = { id: string; codigo: string; nombre: string };

export function ElementoForm({
  initial,
  unidades,
}: {
  initial?: ElementoFormValues;
  unidades: UnidadOption[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveElemento, null);
  const isEdit = Boolean(initial?.id);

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
            <label htmlFor="tipo_elemento" className={labelClassName}>
              Tipo
            </label>
            <select
              id="tipo_elemento"
              name="tipo_elemento"
              required
              defaultValue={initial?.tipo_elemento ?? "insumo"}
              className={fieldClassName}
            >
              {TIPOS_ELEMENTO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="unidad_medida_id" className={labelClassName}>
              Unidad de medida
            </label>
            <select
              id="unidad_medida_id"
              name="unidad_medida_id"
              defaultValue={initial?.unidad_medida_id ?? ""}
              className={fieldClassName}
            >
              <option value="">Sin unidad</option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.codigo} — {u.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="codigo" className={labelClassName}>
              Código (opcional)
            </label>
            <input
              id="codigo"
              name="codigo"
              defaultValue={initial?.codigo ?? ""}
              className={fieldClassName}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="stock_minimo" className={labelClassName}>
              Stock mínimo
            </label>
            <input
              id="stock_minimo"
              name="stock_minimo"
              type="number"
              step="any"
              defaultValue={initial?.stock_minimo ?? ""}
              className={fieldClassName}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="descripcion" className={labelClassName}>
            Descripción
          </label>
          <textarea
            id="descripcion"
            name="descripcion"
            rows={3}
            defaultValue={initial?.descripcion ?? ""}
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
          <SubmitButton>{isEdit ? "Guardar cambios" : "Crear elemento"}</SubmitButton>
          <Link href="/dashboard/maestros/elementos" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton action={deleteElemento} id={initial.id} label="este elemento" />
        </div>
      ) : null}
    </div>
  );
}
