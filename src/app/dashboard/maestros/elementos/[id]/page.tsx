import { ElementoForm } from "@/components/maestros/ElementoForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditarElementoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [{ data: row, error }, { data: unidades }] = await Promise.all([
    supabase
      .from("elemento")
      .select(
        "id, nombre, descripcion, tipo_elemento, unidad_medida_id, codigo, stock_minimo, activo",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("unidad_medida")
      .select("id, codigo, nombre")
      .eq("activo", true)
      .order("codigo"),
  ]);

  if (error || !row) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/elementos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Elementos
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Editar elemento</h1>
      </header>
      <SavedBanner show={ok === "1"} />
      <ElementoForm initial={row} unidades={unidades ?? []} />
    </div>
  );
}
