import { ActivoForm } from "@/components/capital/ActivoForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function ActivoDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [{ data: row, error }, { data: monedas }, { data: proveedores }] = await Promise.all([
    supabase
      .from("activo")
      .select(
        "id, nombre, codigo, tipo, descripcion, fecha_adquisicion, valor_adquisicion, moneda_id, proveedor_id, ubicacion_texto, estado, notas",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase.from("proveedor").select("id, nombre").eq("activo", true).order("nombre"),
  ]);

  if (error || !row) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/activos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Activos
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          {row.nombre}
        </h1>
      </header>
      <SavedBanner show={ok === "1"} />
      <ActivoForm initial={row} monedas={monedas ?? []} proveedores={proveedores ?? []} />
    </div>
  );
}
