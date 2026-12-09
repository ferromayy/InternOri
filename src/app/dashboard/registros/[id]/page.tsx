import { OperacionForm } from "@/components/registros/OperacionForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { loadOperacionCatalogos } from "@/lib/gestion/load-catalogos";
import { labelEstado } from "@/lib/gestion/operacion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditarOperacionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; warn?: string }>;
}) {
  const { id } = await params;
  const { ok, warn } = await searchParams;
  const supabase = await createClient();
  const catalogos = await loadOperacionCatalogos();

  const [{ data: row, error }, { data: lineas }, { data: efectos }, { data: recepciones }] =
    await Promise.all([
      supabase
        .from("operacion")
        .select(
          "id, codigo, tipo_operacion_id, categoria_id, subcategoria_id, proveedor_id, cuenta_financiera_id, moneda_id, monto_total, tipo_cambio, fecha_operacion, fecha_vencimiento, fecha_efectiva, notas, estado",
        )
        .eq("id", id)
        .maybeSingle(),
      supabase
        .from("operacion_linea")
        .select(
          "id, elemento_id, descripcion, cantidad, unidad_medida_id, precio_unitario, orden",
        )
        .eq("operacion_id", id)
        .order("orden"),
      supabase
        .from("operacion_efecto")
        .select("id, modulo, accion, referencia_tipo, referencia_id, created_at")
        .eq("operacion_id", id)
        .order("created_at"),
      supabase
        .from("recepcion")
        .select("id")
        .eq("operacion_id", id)
        .is("anulado_at", null)
        .limit(1),
    ]);

  if (error || !row) notFound();

  const applied = new Set(
    (efectos ?? []).filter((e) => e.accion === "aplicar").map((e) => e.modulo),
  );
  const needsEfectos =
    row.estado === "confirmada" &&
    (!applied.has("finanzas") ||
      ((lineas?.length ?? 0) > 0 && !applied.has("compras")) ||
      ((recepciones?.length ?? 0) > 0 && !applied.has("inventario")));

  const initialLineas =
    lineas?.map((l) => ({
      key: l.id,
      elemento_id: l.elemento_id ?? "",
      descripcion: l.descripcion ?? "",
      cantidad: String(l.cantidad ?? 1),
      unidad_medida_id: l.unidad_medida_id ?? "",
      precio_unitario: String(l.precio_unitario ?? 0),
    })) ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          href="/dashboard/registros"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Registros
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Operación
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Estado:{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            {labelEstado(row.estado)}
          </span>
        </p>
      </header>

      <SavedBanner show={ok === "1"} />
      {warn ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {warn}
        </p>
      ) : null}

      {efectos?.length ? (
        <section className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Efectos aplicados</h2>
          <ul className="mt-2 space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {efectos.map((e) => (
              <li key={e.id}>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{e.modulo}</span>
                {" · "}
                {e.accion}
                {e.referencia_tipo ? ` · ${e.referencia_tipo}` : ""}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-zinc-500">
            Ver también{" "}
            <Link href="/dashboard/finanzas" className="text-sky-700 hover:underline">
              Finanzas
            </Link>{" "}
            y{" "}
            <Link href="/dashboard/compras" className="text-sky-700 hover:underline">
              Compras
            </Link>
            .
          </p>
        </section>
      ) : null}

      <OperacionForm
        initial={{
          ...row,
          lineas: initialLineas.length ? initialLineas : undefined,
        }}
        tipos={catalogos.tipos}
        categorias={catalogos.categorias}
        subcategorias={catalogos.subcategorias}
        monedas={catalogos.monedas}
        proveedores={catalogos.proveedores}
        elementos={catalogos.elementos}
        unidades={catalogos.unidades}
        cuentas={catalogos.cuentas}
        needsEfectos={needsEfectos}
      />
    </div>
  );
}
