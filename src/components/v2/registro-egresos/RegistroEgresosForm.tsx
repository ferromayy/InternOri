"use client";

import { clasificarEgreso, etapaGeneralCompleta } from "@/lib/v2/registro-egresos/classify";
import type { RegistroEgresoDraft } from "@/lib/v2/registro-egresos/types";
import type { EtapaGeneral, TipoOperacion } from "@/lib/v2/registro-egresos/types";
import { draftToApiBody } from "@/lib/v2/registro-egresos/validate";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EtapaGeneralPanel } from "./EtapaGeneralPanel";
import { EtapaProductoPanel } from "./EtapaProductoPanel";
import { FormularioOperacionPanel } from "./FormularioOperacionPanel";
import { ActivoFijoForm } from "./forms/ActivoFijoForm";
import { CafeVerdeEgresoForm } from "./forms/CafeVerdeEgresoForm";
import { GenericoForm } from "./forms/GenericoForm";
import { InsumoProductivoForm } from "./forms/InsumoProductivoForm";
import { ServicioForm } from "./forms/ServicioForm";

const EMPTY_GENERAL: EtapaGeneral = {
  tipoOperacion: "",
  descripcion: "",
  unidadMedida: "",
  cantidad: "",
  tipo_cambio_usd: "",
  costo: "0",
  otros_costos: "0",
  detalle_otros_costos: "",
};

type Props = {
  egresoId?: string;
  initialDraft?: RegistroEgresoDraft;
};

export function RegistroEgresosForm({ egresoId, initialDraft }: Props) {
  const router = useRouter();
  const isEdit = Boolean(egresoId);
  const [general, setGeneral] = useState<EtapaGeneral>(initialDraft?.general ?? EMPTY_GENERAL);
  const [tipoProducto, setTipoProducto] = useState(initialDraft?.tipoProducto ?? "");
  const [initialDetalle] = useState(initialDraft?.detalle ?? {});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generalLista = etapaGeneralCompleta(general);

  const clasificacion = useMemo(() => clasificarEgreso(general), [general]);

  const formulario = clasificacion?.formulario ?? null;
  const mostrarEspecializado = generalLista && tipoProducto.length > 0 && formulario;

  async function persistDraft(draft: RegistroEgresoDraft) {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(
        isEdit ? `/api/v2/registro-egresos/${egresoId}` : "/api/v2/registro-egresos",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draftToApiBody(draft)),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.hint ? `${data.error}. ${data.hint}` : (data.error ?? "Error al guardar"));
        return;
      }
      router.push("/dashboard/v2/registro-egresos");
    } catch {
      setError("Error de red al guardar el registro.");
    } finally {
      setSubmitting(false);
    }
  }

  function buildDraft(detalle: Record<string, unknown>): RegistroEgresoDraft {
    return {
      general,
      clasificacion,
      tipoProducto,
      detalle,
    };
  }

  function onTipoProductoChange(value: string) {
    setTipoProducto(value);
    setSuccess(null);
  }

  function onGeneralChange(next: EtapaGeneral) {
    const operacionCambio = next.tipoOperacion !== general.tipoOperacion;
    setGeneral(next);
    setSuccess(null);
    if (operacionCambio || !etapaGeneralCompleta(next)) {
      setTipoProducto("");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          href="/dashboard/v2/registro-egresos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Volver al libro de egresos
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
          {isEdit ? "Editar egreso" : "Nuevo egreso"}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {isEdit ? "Editar egreso" : "Nuevo egreso"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {isEdit
            ? "Modificá los datos y guardá. Si el egreso tiene tuestes asociados, no podés cambiarlo de café verde a otro tipo."
            : "Un solo formulario que se adapta según el tipo de operación que elijas."}
        </p>
      </header>

      <ol className="flex flex-wrap gap-2 text-xs font-medium">
        {[
          { n: 1, label: "Identificación", done: generalLista },
          { n: 2, label: "Tipo de producto", done: generalLista && !!tipoProducto },
          { n: 3, label: "Detalle especializado", done: !!success },
        ].map((step) => (
          <li
            key={step.n}
            className={`rounded-full px-3 py-1 ${
              step.done
                ? "bg-sky-700 text-white"
                : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            {step.n}. {step.label}
          </li>
        ))}
      </ol>

      <EtapaGeneralPanel value={general} onChange={onGeneralChange} />

      {generalLista && clasificacion ? (
        <>
          <FormularioOperacionPanel clasificacion={clasificacion} />
          <EtapaProductoPanel
            clasificacion={clasificacion}
            tipoOperacion={general.tipoOperacion as TipoOperacion}
            tipoProducto={tipoProducto}
            onTipoProductoChange={onTipoProductoChange}
          />
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Completá la etapa 1 para ver el formulario según el tipo de operación.
        </p>
      )}

      {mostrarEspecializado ? (
        <>
          {formulario === "cafe_verde" ? (
            <CafeVerdeEgresoForm
              general={general}
              submitting={submitting}
              initialDetalle={initialDetalle as Parameters<typeof CafeVerdeEgresoForm>[0]["initialDetalle"]}
              onSubmit={(detalle) => {
                const { fotos, ...rest } = detalle;
                void persistDraft(
                  buildDraft({
                    ...rest,
                    fotos_count: fotos.length || Number(initialDetalle.fotos_count ?? 0),
                  }),
                );
              }}
            />
          ) : null}
          {formulario === "insumo_productivo" ? (
            <InsumoProductivoForm
              general={general}
              tipoProducto={tipoProducto}
              submitting={submitting}
              initialDetalle={initialDetalle}
              onSubmit={(detalle) => void persistDraft(buildDraft(detalle))}
            />
          ) : null}
          {formulario === "activo_fijo" ? (
            <ActivoFijoForm
              general={general}
              submitting={submitting}
              initialDetalle={initialDetalle as Parameters<typeof ActivoFijoForm>[0]["initialDetalle"]}
              onSubmit={(detalle) => void persistDraft(buildDraft(detalle))}
            />
          ) : null}
          {formulario === "servicio" ? (
            <ServicioForm
              general={general}
              submitting={submitting}
              initialDetalle={initialDetalle as Parameters<typeof ServicioForm>[0]["initialDetalle"]}
              onSubmit={(detalle) => void persistDraft(buildDraft(detalle))}
            />
          ) : null}
          {formulario === "generico" ? (
            <GenericoForm
              general={general}
              submitting={submitting}
              initialDetalle={initialDetalle as Parameters<typeof GenericoForm>[0]["initialDetalle"]}
              onSubmit={(detalle) => void persistDraft(buildDraft(detalle))}
            />
          ) : null}
        </>
      ) : generalLista ? (
        <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-6 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Elegí un tipo de producto para abrir el formulario especializado.
        </p>
      ) : null}

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          {success}
        </p>
      ) : null}
    </div>
  );
}
