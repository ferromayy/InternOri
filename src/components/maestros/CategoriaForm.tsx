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
  deleteCategoria,
  saveCategoria,
} from "@/app/dashboard/maestros/actions";
import Link from "next/link";
import { useActionState } from "react";

export type CategoriaFormValues = {
  id?: string;
  tipo_operacion_id?: string;
  codigo?: string;
  nombre?: string;
  descripcion?: string | null;
  orden?: number;
  activo?: boolean;
};

type TipoOption = { id: string; codigo: string; nombre: string };

export function CategoriaForm({
  initial,
  tipos,
}: {
  initial?: CategoriaFormValues;
  tipos: TipoOption[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveCategoria, null);
  const isEdit = Boolean(initial?.id);

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5">
        {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <FormAlert error={state?.error} />

        <div className="space-y-1">
          <label htmlFor="tipo_operacion_id" className={labelClassName}>
            Tipo de operación
          </label>
          <select
            id="tipo_operacion_id"
            name="tipo_operacion_id"
            required
            defaultValue={initial?.tipo_operacion_id ?? tipos[0]?.id ?? ""}
            className={fieldClassName}
          >
            {tipos.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="codigo" className={labelClassName}>
              Código
            </label>
            <input
              id="codigo"
              name="codigo"
              required
              defaultValue={initial?.codigo ?? ""}
              className={fieldClassName}
              placeholder="ej. materia_prima"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="orden" className={labelClassName}>
              Orden
            </label>
            <input
              id="orden"
              name="orden"
              type="number"
              defaultValue={initial?.orden ?? 0}
              className={fieldClassName}
            />
          </div>
        </div>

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

        <div className="space-y-1">
          <label htmlFor="descripcion" className={labelClassName}>
            Descripción
          </label>
          <textarea
            id="descripcion"
            name="descripcion"
            rows={2}
            defaultValue={initial?.descripcion ?? ""}
            className={`${fieldClassName} min-h-[80px]`}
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
          <SubmitButton>{isEdit ? "Guardar cambios" : "Crear categoría"}</SubmitButton>
          <Link href="/dashboard/maestros/categorias" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton
            action={deleteCategoria}
            id={initial.id}
            label="esta categoría (y sus subcategorías)"
          />
        </div>
      ) : null}
    </div>
  );
}
