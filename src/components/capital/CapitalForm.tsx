"use client";

import {
  type ActionState,
  anularMovimientoCapital,
  confirmarMovimientoCapital,
  deleteMovimientoCapital,
  saveMovimientoCapital,
} from "@/app/dashboard/capital/actions";
import { FormAlert } from "@/components/maestros/FormAlert";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import {
  dangerButtonClassName,
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/maestros/form-styles";
import { SubmitButton } from "@/components/maestros/SubmitButton";
import { TIPOS_CAPITAL } from "@/lib/gestion/capital";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

type Option = { id: string; nombre: string; codigo?: string };

export type CapitalInitial = {
  id?: string;
  tipo?: string;
  monto?: number | string;
  moneda_id?: string;
  cuenta_financiera_id?: string | null;
  fecha?: string;
  contraparte?: string | null;
  notas?: string | null;
  estado?: string;
};

function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function StatusButton({
  label,
  pendingLabel,
  className,
  message,
}: {
  label: string;
  pendingLabel: string;
  className: string;
  message: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function CapitalForm({
  initial,
  monedas,
  cuentas,
}: {
  initial?: CapitalInitial;
  monedas: Option[];
  cuentas: Option[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveMovimientoCapital, null);
  const editable = !initial?.id || initial.estado === "borrador";
  const defaultMoneda =
    initial?.moneda_id ?? monedas.find((m) => m.codigo === "ARS")?.id ?? monedas[0]?.id ?? "";

  return (
    <div className="space-y-6">
      <form action={action} className="space-y-5">
        {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <FormAlert error={state?.error} />

        <fieldset disabled={!editable} className="space-y-5 disabled:opacity-70">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="tipo" className={labelClassName}>
                Tipo
              </label>
              <select
                id="tipo"
                name="tipo"
                required
                defaultValue={initial?.tipo ?? "aporte"}
                className={fieldClassName}
              >
                {TIPOS_CAPITAL.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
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
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="monto" className={labelClassName}>
                Monto
              </label>
              <input
                id="monto"
                name="monto"
                type="number"
                step="any"
                min="0"
                required
                defaultValue={initial?.monto != null ? String(initial.monto) : ""}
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
            <label htmlFor="cuenta_financiera_id" className={labelClassName}>
              Cuenta de caja
            </label>
            <select
              id="cuenta_financiera_id"
              name="cuenta_financiera_id"
              defaultValue={initial?.cuenta_financiera_id ?? cuentas[0]?.id ?? ""}
              className={fieldClassName}
            >
              <option value="">Automática</option>
              {cuentas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <p className="text-xs text-zinc-500">
              Al confirmar, se crea el movimiento de caja (entrada o salida según el tipo).
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="contraparte" className={labelClassName}>
              Contraparte (socio / banco)
            </label>
            <input
              id="contraparte"
              name="contraparte"
              defaultValue={initial?.contraparte ?? ""}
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
        </fieldset>

        {editable ? (
          <div className="flex flex-wrap gap-3">
            <SubmitButton>{initial?.id ? "Guardar borrador" : "Crear borrador"}</SubmitButton>
            <Link href="/dashboard/capital" className={secondaryButtonClassName}>
              Volver
            </Link>
          </div>
        ) : (
          <Link href="/dashboard/capital" className={secondaryButtonClassName}>
            Volver al listado
          </Link>
        )}
      </form>

      {initial?.id ? (
        <div className="flex flex-wrap gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          {initial.estado === "borrador" ? (
            <form action={confirmarMovimientoCapital}>
              <input type="hidden" name="id" value={initial.id} />
              <StatusButton
                label="Confirmar"
                pendingLabel="Confirmando…"
                className={primaryButtonClassName}
                message="¿Confirmar y registrar el movimiento en caja?"
              />
            </form>
          ) : null}
          {initial.estado !== "anulado" ? (
            <form action={anularMovimientoCapital}>
              <input type="hidden" name="id" value={initial.id} />
              <StatusButton
                label="Anular"
                pendingLabel="Anulando…"
                className={dangerButtonClassName}
                message="¿Anular este movimiento de capital?"
              />
            </form>
          ) : null}
          {initial.estado === "borrador" ? (
            <DeleteButton
              action={deleteMovimientoCapital}
              id={initial.id}
              label="este borrador de capital"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
