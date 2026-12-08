"use client";

import { FormAlert } from "@/components/maestros/FormAlert";
import { fieldClassName, primaryButtonClassName } from "@/components/maestros/form-styles";
import { type ActionState, saveSubcategoria } from "@/app/dashboard/maestros/actions";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

function InlineSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={primaryButtonClassName}>
      {pending ? "Guardando…" : "Agregar subcategoría"}
    </button>
  );
}

export function SubcategoriaForm({ categoriaId }: { categoriaId: string }) {
  const [state, action] = useActionState<ActionState, FormData>(saveSubcategoria, null);

  return (
    <form action={action} className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <input type="hidden" name="categoria_id" value={categoriaId} />
      <input type="hidden" name="activo" value="on" />
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Nueva subcategoría</h3>
      <FormAlert error={state?.error} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="sub_codigo" className="text-xs font-medium text-zinc-600">
            Código
          </label>
          <input id="sub_codigo" name="codigo" required className={fieldClassName} />
        </div>
        <div className="space-y-1">
          <label htmlFor="sub_orden" className="text-xs font-medium text-zinc-600">
            Orden
          </label>
          <input id="sub_orden" name="orden" type="number" defaultValue={0} className={fieldClassName} />
        </div>
      </div>

      <div className="space-y-1">
        <label htmlFor="sub_nombre" className="text-xs font-medium text-zinc-600">
          Nombre
        </label>
        <input id="sub_nombre" name="nombre" required className={fieldClassName} />
      </div>

      <InlineSubmit />
    </form>
  );
}
