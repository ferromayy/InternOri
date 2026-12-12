import { CompletarTuesteForm } from "@/components/produccion/CompletarTuesteForm";
import { OrdenProduccionForm } from "@/components/produccion/OrdenProduccionForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { labelEstadoProduccion } from "@/lib/gestion/produccion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function OrdenProduccionDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [
    { data: row, error },
    { data: elementos },
    { data: ubicaciones },
    { data: unidades },
  ] = await Promise.all([
    supabase
      .from("orden_produccion")
      .select(
        "id, codigo, elemento_verde_id, elemento_tostado_id, ubicacion_id, unidad_medida_id, cantidad_verde, cantidad_tostada, merma_kg, merma_pct, rendimiento_pct, fecha, fecha_tueste, estado, notas, verde:elemento_verde_id ( nombre ), tostado:elemento_tostado_id ( nombre ), unidad:unidad_medida_id ( codigo )",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("elemento")
      .select("id, nombre, tipo_elemento, unidad_medida_id, codigo")
      .eq("activo", true)
      .order("nombre"),
    supabase.from("ubicacion").select("id, nombre").eq("activo", true).order("nombre"),
    supabase.from("unidad_medida").select("id, codigo, nombre").eq("activo", true).order("codigo"),
  ]);

  if (error || !row) notFound();

  const unidad = Array.isArray(row.unidad) ? row.unidad[0] : row.unidad;
  const unidadLabel = (unidad as { codigo?: string } | null)?.codigo ?? "kg";
  const verde = Array.isArray(row.verde) ? row.verde[0] : row.verde;
  const tostado = Array.isArray(row.tostado) ? row.tostado[0] : row.tostado;
  const canComplete = row.estado === "borrador" || row.estado === "en_proceso";

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <header>
        <Link
          href="/dashboard/produccion"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Producción
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Orden de tueste
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {(verde as { nombre?: string } | null)?.nombre ?? "Verde"} →{" "}
          {(tostado as { nombre?: string } | null)?.nombre ?? "tostado pendiente"} ·{" "}
          {labelEstadoProduccion(row.estado)}
        </p>
      </header>

      <SavedBanner show={ok === "1"} />

      {row.estado === "completada" ? (
        <dl className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900 sm:grid-cols-2">
          <div>
            <dt className="text-xs text-zinc-500">Peso verde</dt>
            <dd className="font-semibold tabular-nums">
              {Number(row.cantidad_verde).toLocaleString("es-AR")} {unidadLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Peso tostado</dt>
            <dd className="font-semibold tabular-nums">
              {Number(row.cantidad_tostada).toLocaleString("es-AR")} {unidadLabel}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Merma</dt>
            <dd className="font-semibold tabular-nums">
              {Number(row.merma_kg).toLocaleString("es-AR")} {unidadLabel} ({row.merma_pct}%)
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Rendimiento</dt>
            <dd className="font-semibold tabular-nums">{row.rendimiento_pct}%</dd>
          </div>
        </dl>
      ) : null}

      {canComplete ? (
        <CompletarTuesteForm
          ordenId={id}
          cantidadVerde={Number(row.cantidad_verde)}
          unidadLabel={unidadLabel}
          elementoVerdeId={row.elemento_verde_id}
          elementoTostadoId={row.elemento_tostado_id}
          elementos={elementos ?? []}
        />
      ) : null}

      <OrdenProduccionForm
        initial={row}
        elementos={elementos ?? []}
        ubicaciones={ubicaciones ?? []}
        unidades={unidades ?? []}
      />
    </div>
  );
}
