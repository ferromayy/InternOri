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
  deleteUbicacion,
  saveUbicacion,
} from "@/app/dashboard/maestros/actions";
import Link from "next/link";
import { useActionState } from "react";

export type UbicacionFormValues = {
  id?: string;
  nombre?: string;
  descripcion?: string | null;
  activo?: boolean;
};

export function UbicacionForm({ initial }: { initial?: UbicacionFormValues }) {
  const [state, action] = useActionState<ActionState, FormData>(saveUbicacion, null);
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
          <SubmitButton>{isEdit ? "Guardar cambios" : "Crear ubicación"}</SubmitButton>
          <Link href="/dashboard/maestros/ubicaciones" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton action={deleteUbicacion} id={initial.id} label="esta ubicación" />
        </div>
      ) : null}
    </div>
  );
}
