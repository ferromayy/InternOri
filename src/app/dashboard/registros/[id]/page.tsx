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
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();
  const catalogos = await loadOperacionCatalogos();

  const [{ data: row, error }, { data: lineas }] = await Promise.all([
    supabase
      .from("operacion")
      .select(
        "id, codigo, tipo_operacion_id, categoria_id, subcategoria_id, proveedor_id, moneda_id, monto_total, tipo_cambio, fecha_operacion, fecha_vencimiento, fecha_efectiva, notas, estado",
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
  ]);

  if (error || !row) notFound();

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
          Estado: <span className="font-medium text-zinc-800 dark:text-zinc-200">{labelEstado(row.estado)}</span>
        </p>
      </header>

      <SavedBanner show={ok === "1"} />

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
      />
    </div>
  );
}
