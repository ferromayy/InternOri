"use client";

import {
  type ActionState,
  deleteActivo,
  saveActivo,
} from "@/app/dashboard/capital/actions";
import { FormAlert } from "@/components/maestros/FormAlert";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import {
  fieldClassName,
  labelClassName,
  secondaryButtonClassName,
} from "@/components/maestros/form-styles";
import { SubmitButton } from "@/components/maestros/SubmitButton";
import { TIPOS_ACTIVO } from "@/lib/gestion/capital";
import Link from "next/link";
import { useActionState } from "react";

type Option = { id: string; nombre: string; codigo?: string };

export type ActivoInitial = {
  id?: string;
  nombre?: string;
  codigo?: string | null;
  tipo?: string;
  descripcion?: string | null;
  fecha_adquisicion?: string | null;
  valor_adquisicion?: number | string | null;
  moneda_id?: string | null;
  proveedor_id?: string | null;
  ubicacion_texto?: string | null;
  estado?: string;
  notas?: string | null;
};

export function ActivoForm({
  initial,
  monedas,
  proveedores,
}: {
  initial?: ActivoInitial;
  monedas: Option[];
  proveedores: Option[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveActivo, null);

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
            placeholder="ej. Tostadora 5 kg"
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
              defaultValue={initial?.tipo ?? "equipo"}
              className={fieldClassName}
            >
              {TIPOS_ACTIVO.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="estado" className={labelClassName}>
              Estado
            </label>
            <select
              id="estado"
              name="estado"
              defaultValue={initial?.estado ?? "en_uso"}
              className={fieldClassName}
            >
              <option value="en_uso">En uso</option>
              <option value="en_reparacion">En reparación</option>
              <option value="baja">Baja</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="codigo" className={labelClassName}>
              Código
            </label>
            <input
              id="codigo"
              name="codigo"
              defaultValue={initial?.codigo ?? ""}
              className={fieldClassName}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="fecha_adquisicion" className={labelClassName}>
              Fecha de adquisición
            </label>
            <input
              id="fecha_adquisicion"
              name="fecha_adquisicion"
              type="date"
              defaultValue={initial?.fecha_adquisicion ?? ""}
              className={fieldClassName}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="valor_adquisicion" className={labelClassName}>
              Valor de adquisición
            </label>
            <input
              id="valor_adquisicion"
              name="valor_adquisicion"
              type="number"
              step="any"
              min="0"
              defaultValue={
                initial?.valor_adquisicion != null ? String(initial.valor_adquisicion) : ""
              }
              className={fieldClassName}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="moneda_id" className={labelClassName}>
              Moneda
            </label>
            <select
              id="moneda_id"
              name="moneda_id"
              defaultValue={
                initial?.moneda_id ??
                monedas.find((m) => m.codigo === "ARS")?.id ??
                ""
              }
              className={fieldClassName}
            >
              <option value="">—</option>
              {monedas.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.codigo}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="proveedor_id" className={labelClassName}>
            Proveedor
          </label>
          <select
            id="proveedor_id"
            name="proveedor_id"
            defaultValue={initial?.proveedor_id ?? ""}
            className={fieldClassName}
          >
            <option value="">Sin proveedor</option>
            {proveedores.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="ubicacion_texto" className={labelClassName}>
            Ubicación / dónde está
          </label>
          <input
            id="ubicacion_texto"
            name="ubicacion_texto"
            defaultValue={initial?.ubicacion_texto ?? ""}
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

        <div className="space-y-1">
          <label htmlFor="notas" className={labelClassName}>
            Notas
          </label>
          <textarea
            id="notas"
            name="notas"
            rows={2}
            defaultValue={initial?.notas ?? ""}
            className={`${fieldClassName} min-h-[80px]`}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <SubmitButton>{initial?.id ? "Guardar cambios" : "Crear activo"}</SubmitButton>
          <Link href="/dashboard/activos" className={secondaryButtonClassName}>
            Cancelar
          </Link>
        </div>
      </form>

      {initial?.id ? (
        <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <DeleteButton action={deleteActivo} id={initial.id} label="este activo" />
        </div>
      ) : null}
    </div>
  );
}
