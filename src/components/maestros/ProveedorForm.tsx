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
  deleteProveedor,
  saveProveedor,
} from "@/app/dashboard/maestros/actions";
import Link from "next/link";
import { useActionState } from "react";

export type ProveedorFormValues = {
  id?: string;
  nombre?: string;
  cuit?: string | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  notas?: string | null;
  activo?: boolean;
};

export function ProveedorForm({ initial }: { initial?: ProveedorFormValues }) {
  const [state, action] = useActionState<ActionState, FormData>(saveProveedor, null);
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
            <label htmlFor="cuit" className={labelClassName}>
              CUIT
            </label>
            <input id="cuit" name="cuit" defaultValue={initial?.cuit ?? ""} className={fieldClassName} />
          </div>
          <div className="space-y-1">
            <label htmlFor="telefono" className={labelClassName}>
              Teléfono
            </label>
            <input
              id="telefono"
              name="telefono"
              defaultValue={initial?.telefono ?? ""}
              className={fieldClassName}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className={labelClassName}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            defaultValue={initial?.email ?? ""}
            className={fieldClassName}
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="direccion" className={labelClassName}>
            Dirección
          </label>
          <input
            id="direccion"
            name="direccion"
            defaultValue={initial?.direccion ?? ""}
            className={fieldClassName}
          />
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
          <SubmitButton>{isEdit ? "Guardar cambios" : "Crear proveedor"}</SubmitButton>
          <Link href="/dashboard/maestros/proveedores" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton action={deleteProveedor} id={initial.id} label="este proveedor" />
        </div>
      ) : null}
    </div>
  );
}
