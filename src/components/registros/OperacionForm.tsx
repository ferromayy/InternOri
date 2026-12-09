"use client";

import {
  type ActionState,
  anularOperacion,
  confirmOperacion,
  deleteOperacion,
  reaplicarEfectosOperacion,
  saveOperacion,
} from "@/app/dashboard/registros/actions";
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
import type { LineaDraft } from "@/lib/gestion/operacion";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";

type Option = { id: string; nombre: string; codigo?: string };
type CategoriaOption = Option & { tipo_operacion_id: string };
type SubcategoriaOption = Option & { categoria_id: string };
type ElementoOption = Option & {
  unidad_medida_id: string | null;
  tipo_elemento: string;
};

export type OperacionInitial = {
  id?: string;
  codigo?: string | null;
  tipo_operacion_id?: string;
  categoria_id?: string | null;
  subcategoria_id?: string | null;
  proveedor_id?: string | null;
  cuenta_financiera_id?: string | null;
  moneda_id?: string;
  monto_total?: number | string | null;
  tipo_cambio?: number | string | null;
  fecha_operacion?: string;
  fecha_vencimiento?: string | null;
  fecha_efectiva?: string | null;
  notas?: string | null;
  estado?: string;
  lineas?: LineaDraft[];
};

type CuentaOption = Option & { moneda_id: string; tipo: string };

function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

function newLine(): LineaDraft {
  return {
    key: crypto.randomUUID(),
    elemento_id: "",
    descripcion: "",
    cantidad: "1",
    unidad_medida_id: "",
    precio_unitario: "0",
  };
}

function StatusButton({
  label,
  pendingLabel,
  className,
  confirmMessage,
}: {
  label: string;
  pendingLabel: string;
  className: string;
  confirmMessage: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export function OperacionForm({
  initial,
  tipos,
  categorias,
  subcategorias,
  monedas,
  proveedores,
  elementos,
  unidades,
  cuentas,
  needsEfectos = false,
}: {
  initial?: OperacionInitial;
  tipos: Option[];
  categorias: CategoriaOption[];
  subcategorias: SubcategoriaOption[];
  monedas: Option[];
  proveedores: Option[];
  elementos: ElementoOption[];
  unidades: Option[];
  cuentas: CuentaOption[];
  /** Confirmada antes de Fase 5: falta generar caja/compra */
  needsEfectos?: boolean;
}) {
  const [state, action] = useActionState<ActionState, FormData>(saveOperacion, null);
  const isEdit = Boolean(initial?.id);
  const estado = initial?.estado ?? "borrador";
  const editable = !initial?.id || estado === "borrador" || estado === "pendiente_clasificacion";

  const defaultTipo = initial?.tipo_operacion_id ?? tipos[0]?.id ?? "";
  const defaultMoneda =
    initial?.moneda_id ?? monedas.find((m) => m.codigo === "ARS")?.id ?? monedas[0]?.id ?? "";

  const [tipoId, setTipoId] = useState(defaultTipo);
  const [categoriaId, setCategoriaId] = useState(initial?.categoria_id ?? "");
  const [subcategoriaId, setSubcategoriaId] = useState(initial?.subcategoria_id ?? "");
  const [lineas, setLineas] = useState<LineaDraft[]>(
    initial?.lineas?.length ? initial.lineas : [newLine()],
  );

  const categoriasFiltradas = useMemo(
    () => categorias.filter((c) => c.tipo_operacion_id === tipoId),
    [categorias, tipoId],
  );
  const subcategoriasFiltradas = useMemo(
    () => subcategorias.filter((s) => s.categoria_id === categoriaId),
    [subcategorias, categoriaId],
  );

  const totalLineas = lineas.reduce((acc, l) => {
    const c = Number(String(l.cantidad).replace(",", "."));
    const p = Number(String(l.precio_unitario).replace(",", "."));
    if (!Number.isFinite(c) || !Number.isFinite(p)) return acc;
    return acc + c * p;
  }, 0);

  function updateLinea(key: string, patch: Partial<LineaDraft>) {
    setLineas((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function onElementoChange(key: string, elementoId: string) {
    const el = elementos.find((e) => e.id === elementoId);
    updateLinea(key, {
      elemento_id: elementoId,
      unidad_medida_id: el?.unidad_medida_id ?? "",
      descripcion: el ? el.nombre : "",
    });
  }

  const lineasJson = JSON.stringify(
    lineas
      .filter((l) => l.elemento_id || l.descripcion.trim())
      .map(({ elemento_id, descripcion, cantidad, unidad_medida_id, precio_unitario }) => ({
        elemento_id,
        descripcion,
        cantidad,
        unidad_medida_id,
        precio_unitario,
      })),
  );

  return (
    <div className="space-y-8">
      <form action={action} className="space-y-6">
        {initial?.id ? <input type="hidden" name="id" value={initial.id} /> : null}
        <input type="hidden" name="estado" value={estado} />
        <input type="hidden" name="lineas_json" value={lineasJson} />
        <FormAlert error={state?.error} />

        <fieldset disabled={!editable} className="space-y-5 disabled:opacity-70">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="tipo_operacion_id" className={labelClassName}>
                Tipo
              </label>
              <select
                id="tipo_operacion_id"
                name="tipo_operacion_id"
                required
                value={tipoId}
                onChange={(e) => {
                  setTipoId(e.target.value);
                  setCategoriaId("");
                  setSubcategoriaId("");
                }}
                className={fieldClassName}
              >
                {tipos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="fecha_operacion" className={labelClassName}>
                Fecha
              </label>
              <input
                id="fecha_operacion"
                name="fecha_operacion"
                type="date"
                required
                defaultValue={initial?.fecha_operacion ?? todayISO()}
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="categoria_id" className={labelClassName}>
                Categoría
              </label>
              <select
                id="categoria_id"
                name="categoria_id"
                value={categoriaId}
                onChange={(e) => {
                  setCategoriaId(e.target.value);
                  setSubcategoriaId("");
                }}
                className={fieldClassName}
              >
                <option value="">Sin categoría</option>
                {categoriasFiltradas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="subcategoria_id" className={labelClassName}>
                Subcategoría
              </label>
              <select
                id="subcategoria_id"
                name="subcategoria_id"
                value={subcategoriaId}
                onChange={(e) => setSubcategoriaId(e.target.value)}
                className={fieldClassName}
              >
                <option value="">Sin subcategoría</option>
                {subcategoriasFiltradas.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              <label htmlFor="cuenta_financiera_id" className={labelClassName}>
                Cuenta (caja/banco)
              </label>
              <select
                id="cuenta_financiera_id"
                name="cuenta_financiera_id"
                defaultValue={
                  initial?.cuenta_financiera_id ?? cuentas[0]?.id ?? ""
                }
                className={fieldClassName}
              >
                <option value="">Automática (primera activa)</option>
                {cuentas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
              </select>
              <p className="text-xs text-zinc-500">
                Al confirmar, se registra el movimiento de caja en esta cuenta.
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="codigo" className={labelClassName}>
              Código interno
            </label>
            <input
              id="codigo"
              name="codigo"
              defaultValue={initial?.codigo ?? ""}
              className={fieldClassName}
              placeholder="Opcional"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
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
            <div className="space-y-1">
              <label htmlFor="monto_total" className={labelClassName}>
                Monto (si no hay líneas)
              </label>
              <input
                id="monto_total"
                name="monto_total"
                type="number"
                step="any"
                min="0"
                defaultValue={
                  initial?.monto_total != null ? String(initial.monto_total) : "0"
                }
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="tipo_cambio" className={labelClassName}>
                Tipo de cambio
              </label>
              <input
                id="tipo_cambio"
                name="tipo_cambio"
                type="number"
                step="any"
                defaultValue={
                  initial?.tipo_cambio != null ? String(initial.tipo_cambio) : ""
                }
                className={fieldClassName}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="fecha_vencimiento" className={labelClassName}>
                Vencimiento
              </label>
              <input
                id="fecha_vencimiento"
                name="fecha_vencimiento"
                type="date"
                defaultValue={initial?.fecha_vencimiento ?? ""}
                className={fieldClassName}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="fecha_efectiva" className={labelClassName}>
                Fecha efectiva
              </label>
              <input
                id="fecha_efectiva"
                name="fecha_efectiva"
                type="date"
                defaultValue={initial?.fecha_efectiva ?? ""}
                className={fieldClassName}
              />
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

          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Líneas</h2>
                <p className="text-xs text-zinc-500">
                  Total líneas:{" "}
                  <span className="font-medium tabular-nums text-zinc-800 dark:text-zinc-200">
                    {totalLineas.toLocaleString("es-AR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </p>
              </div>
              {editable ? (
                <button
                  type="button"
                  className={secondaryButtonClassName}
                  onClick={() => setLineas((prev) => [...prev, newLine()])}
                >
                  Agregar línea
                </button>
              ) : null}
            </div>

            <div className="space-y-3">
              {lineas.map((linea, index) => (
                <div
                  key={linea.key}
                  className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Línea {index + 1}
                    </p>
                    {editable && lineas.length > 1 ? (
                      <button
                        type="button"
                        className="text-xs font-medium text-red-600 hover:underline"
                        onClick={() =>
                          setLineas((prev) => prev.filter((l) => l.key !== linea.key))
                        }
                      >
                        Quitar
                      </button>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    <label className={labelClassName}>Elemento</label>
                    <select
                      value={linea.elemento_id}
                      onChange={(e) => onElementoChange(linea.key, e.target.value)}
                      className={fieldClassName}
                    >
                      <option value="">Sin elemento (solo texto)</option>
                      {elementos.map((el) => (
                        <option key={el.id} value={el.id}>
                          {el.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className={labelClassName}>Descripción</label>
                    <input
                      value={linea.descripcion}
                      onChange={(e) => updateLinea(linea.key, { descripcion: e.target.value })}
                      className={fieldClassName}
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className={labelClassName}>Cantidad</label>
                      <input
                        type="number"
                        step="any"
                        value={linea.cantidad}
                        onChange={(e) => updateLinea(linea.key, { cantidad: e.target.value })}
                        className={fieldClassName}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className={labelClassName}>Unidad</label>
                      <select
                        value={linea.unidad_medida_id}
                        onChange={(e) =>
                          updateLinea(linea.key, { unidad_medida_id: e.target.value })
                        }
                        className={fieldClassName}
                      >
                        <option value="">—</option>
                        {unidades.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.codigo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className={labelClassName}>Precio unitario</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={linea.precio_unitario}
                        onChange={(e) =>
                          updateLinea(linea.key, { precio_unitario: e.target.value })
                        }
                        className={fieldClassName}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </fieldset>

        {editable ? (
          <div className="flex flex-wrap gap-3">
            <SubmitButton>{isEdit ? "Guardar borrador" : "Crear borrador"}</SubmitButton>
            <Link href="/dashboard/registros" className={secondaryButtonClassName}>
              Volver
            </Link>
          </div>
        ) : (
          <Link href="/dashboard/registros" className={secondaryButtonClassName}>
            Volver al listado
          </Link>
        )}
      </form>

      {initial?.id ? (
        <div className="flex flex-wrap gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
          {estado === "borrador" || estado === "pendiente_clasificacion" ? (
            <form action={confirmOperacion}>
              <input type="hidden" name="id" value={initial.id} />
              <StatusButton
                label="Confirmar"
                pendingLabel="Confirmando…"
                className={primaryButtonClassName}
                confirmMessage="¿Confirmar? Se registrará el movimiento de caja y, si hay líneas de egreso, la compra/recepción."
              />
            </form>
          ) : null}

          {estado === "confirmada" && needsEfectos ? (
            <form action={reaplicarEfectosOperacion}>
              <input type="hidden" name="id" value={initial.id} />
              <StatusButton
                label="Completar efectos pendientes"
                pendingLabel="Generando…"
                className={primaryButtonClassName}
                confirmMessage="¿Generar los efectos que falten (caja, compra y/o stock)?"
              />
            </form>
          ) : null}

          {estado !== "anulada" ? (
            <form action={anularOperacion}>
              <input type="hidden" name="id" value={initial.id} />
              <StatusButton
                label="Anular"
                pendingLabel="Anulando…"
                className={dangerButtonClassName}
                confirmMessage="¿Anular esta operación?"
              />
            </form>
          ) : null}

          {estado === "borrador" ? (
            <DeleteButton action={deleteOperacion} id={initial.id} label="este borrador" />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
