"use client";

import {
  type ActionState,
  anularOrdenProduccion,
  deleteOrdenProduccion,
  saveOrdenProduccion,
} from "@/app/dashboard/produccion/actions";
import { FormAlert } from "@/components/maestros/FormAlert";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import {
  dangerButtonClassName,
  fieldClassName,
  labelClassName,
  secondaryButtonClassName,
} from "@/components/maestros/form-styles";
import { SubmitButton } from "@/components/maestros/SubmitButton";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

type Option = { id: string; nombre: string; codigo?: string | null };
type ElementoOption = Option & {
  tipo_elemento: string;
  unidad_medida_id: string | null;
};

export type OrdenInitial = {
  id?: string;
  codigo?: string | null;
  elemento_verde_id?: string;
  elemento_tostado_id?: string;
  ubicacion_id?: string;
  unidad_medida_id?: string | null;
  cantidad_verde?: number | string;
  fecha?: string;
  notas?: string | null;
  estado?: string;
};

function todayISO() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function AnularSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={dangerButtonClassName}
      onClick={(e) => {
        if (!confirm("¿Anular esta orden de producción?")) e.preventDefault();
      }}
    >
      {pending ? "Anulando…" : "Anular"}
    </button>
  );
}

export function OrdenProduccionForm({
  initial,
  elementos,
  ubicaciones,
  unidades,
}: {
  initial?: OrdenInitial;
  elementos: ElementoOption[];
  ubicaciones: Option[];
  unidades: Option[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveOrdenProduccion, null);
  const editable =
    !initial?.id || initial.estado === "borrador" || initial.estado === "en_proceso";
  const verdes = elementos.filter(
    (e) => e.tipo_elemento === "cafe_verde" || e.tipo_elemento === "insumo",
  );
  const tostados = elementos.filter(
    (e) => e.tipo_elemento === "cafe_tostado" || e.tipo_elemento === "otro",
  );
  const verdesOpts = verdes.length ? verdes : elementos;
  const tostadosOpts = tostados.length ? tostados : elementos;

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5">
        {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <FormAlert error={state?.error} />

        <fieldset disabled={!editable} className="space-y-5 disabled:opacity-70">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="fecha" className={labelClassName}>
                Fecha
              </label>
              <input
                id="fecha"
                name="fecha"
                type="date"
                required
                defaultValue={initial?.fecha ?? todayISO()}
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="codigo" className={labelClassName}>
                Código / lote tueste
              </label>
              <input
                id="codigo"
                name="codigo"
                defaultValue={initial?.codigo ?? ""}
                className={fieldClassName}
                placeholder="Opcional"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="elemento_verde_id" className={labelClassName}>
              Café verde a tostar
            </label>
            <select
              id="elemento_verde_id"
              name="elemento_verde_id"
              required
              defaultValue={initial?.elemento_verde_id ?? ""}
              className={fieldClassName}
            >
              <option value="" disabled>
                Elegí elemento
              </option>
              {verdesOpts.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500">
              Al completar el tueste, esta cantidad sale del inventario.
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="elemento_tostado_id" className={labelClassName}>
              Café tostado (opcional por ahora)
            </label>
            <select
              id="elemento_tostado_id"
              name="elemento_tostado_id"
              defaultValue={initial?.elemento_tostado_id ?? ""}
              className={fieldClassName}
            >
              <option value="">Todavía no tostado — completar después</option>
              {tostadosOpts.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500">
              No entra al stock hasta que completes el tueste con el peso final.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="cantidad_verde" className={labelClassName}>
                Peso verde
              </label>
              <input
                id="cantidad_verde"
                name="cantidad_verde"
                type="number"
                step="any"
                min="0"
                required
                defaultValue={
                  initial?.cantidad_verde != null ? String(initial.cantidad_verde) : ""
                }
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="unidad_medida_id" className={labelClassName}>
                Unidad
              </label>
              <select
                id="unidad_medida_id"
                name="unidad_medida_id"
                defaultValue={
                  initial?.unidad_medida_id ??
                  unidades.find((u) => u.codigo === "kg")?.id ??
                  unidades[0]?.id ??
                  ""
                }
                className={fieldClassName}
              >
                {unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.codigo} — {u.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="ubicacion_id" className={labelClassName}>
                Ubicación
              </label>
              <select
                id="ubicacion_id"
                name="ubicacion_id"
                required
                defaultValue={initial?.ubicacion_id ?? ubicaciones[0]?.id ?? ""}
                className={fieldClassName}
              >
                {ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre}
                  </option>
                ))}
              </select>
            </div>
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
        </fieldset>

        {editable ? (
          <div className="flex flex-wrap gap-3">
            <SubmitButton>{initial?.id ? "Guardar" : "Crear orden"}</SubmitButton>
            <Link href="/dashboard/produccion" className={secondaryButtonClassName}>
              Volver
            </Link>
          </div>
        ) : (
          <Link href="/dashboard/produccion" className={secondaryButtonClassName}>
            Volver al listado
          </Link>
        )}
      </form>

      {initial?.id && initial.estado !== "anulada" ? (
        <div className="flex flex-wrap gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          <form action={anularOrdenProduccion}>
            <input type="hidden" name="id" value={initial.id} />
            <AnularSubmit />
          </form>
          {initial.estado === "borrador" ? (
            <DeleteButton
              action={deleteOrdenProduccion}
              id={initial.id}
              label="este borrador de producción"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
