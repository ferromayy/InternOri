"use client";

import {
  type ActionState,
  completarOrdenProduccion,
} from "@/app/dashboard/produccion/actions";
import { FormAlert } from "@/components/maestros/FormAlert";
import {
  fieldClassName,
  labelClassName,
  primaryButtonClassName,
} from "@/components/maestros/form-styles";
import { calcularTueste } from "@/lib/gestion/produccion";
import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";

function CompletarSubmit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={primaryButtonClassName}>
      {pending ? "Completando…" : "Completar tueste"}
    </button>
  );
}

function todayISO() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

type ElementoOption = { id: string; nombre: string; tipo_elemento: string };

export function CompletarTuesteForm({
  ordenId,
  cantidadVerde,
  unidadLabel,
  elementoVerdeId,
  elementoTostadoId,
  elementos,
}: {
  ordenId: string;
  cantidadVerde: number;
  unidadLabel: string;
  elementoVerdeId: string;
  elementoTostadoId?: string | null;
  elementos: ElementoOption[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(
    completarOrdenProduccion,
    null,
  );
  const [tostado, setTostado] = useState("");

  const tostadosOpts = elementos.filter(
    (e) =>
      e.id !== elementoVerdeId &&
      (e.tipo_elemento === "cafe_tostado" ||
        e.tipo_elemento === "otro" ||
        e.tipo_elemento === "insumo"),
  );
  const opciones = tostadosOpts.length
    ? tostadosOpts
    : elementos.filter((e) => e.id !== elementoVerdeId);

  const preview = useMemo(() => {
    const n = Number(String(tostado).replace(",", "."));
    if (!tostado || !Number.isFinite(n) || n <= 0) return null;
    try {
      return calcularTueste(cantidadVerde, n);
    } catch {
      return null;
    }
  }, [tostado, cantidadVerde]);

  return (
    <form
      action={action}
      className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
    >
      <input type="hidden" name="id" value={ordenId} />
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
        Completar tueste (recién acá entra el tostado al stock)
      </h2>
      <p className="text-sm text-zinc-500">
        Verde de esta tanda:{" "}
        <span className="font-medium text-zinc-800 dark:text-zinc-200">
          {cantidadVerde.toLocaleString("es-AR")} {unidadLabel}
        </span>
        . Cuando termines de tostar, cargá el producto tostado y el peso final.
      </p>
      <FormAlert error={state?.error} />

      <div className="space-y-1">
        <label htmlFor="elemento_tostado_id" className={labelClassName}>
          Café tostado que entra al stock
        </label>
        <select
          id="elemento_tostado_id"
          name="elemento_tostado_id"
          required
          defaultValue={elementoTostadoId ?? ""}
          className={fieldClassName}
        >
          <option value="" disabled>
            Elegí elemento tostado
          </option>
          {opciones.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor="cantidad_tostada" className={labelClassName}>
            Peso tostado ({unidadLabel})
          </label>
          <input
            id="cantidad_tostada"
            name="cantidad_tostada"
            type="number"
            step="any"
            min="0"
            required
            value={tostado}
            onChange={(e) => setTostado(e.target.value)}
            className={fieldClassName}
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="fecha_tueste" className={labelClassName}>
            Fecha de tueste
          </label>
          <input
            id="fecha_tueste"
            name="fecha_tueste"
            type="date"
            defaultValue={todayISO()}
            className={fieldClassName}
          />
        </div>
      </div>

      {preview ? (
        <dl className="grid gap-2 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-950/50 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-zinc-500">Merma</dt>
            <dd className="font-semibold tabular-nums">
              {preview.mermaKg.toLocaleString("es-AR")} {unidadLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">% merma</dt>
            <dd className="font-semibold tabular-nums">{preview.mermaPct}%</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Rendimiento</dt>
            <dd className="font-semibold tabular-nums">{preview.rendimientoPct}%</dd>
          </div>
        </dl>
      ) : null}

      <CompletarSubmit />
    </form>
  );
}
