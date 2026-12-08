import { SavedBanner } from "@/components/maestros/SavedBanner";
import { UbicacionForm } from "@/components/maestros/UbicacionForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditarUbicacionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("ubicacion")
    .select("id, nombre, descripcion, activo")
    .eq("id", id)
    .maybeSingle();

  if (error || !row) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/ubicaciones"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Ubicaciones
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Editar ubicación</h1>
      </header>
      <SavedBanner show={ok === "1"} />
      <UbicacionForm initial={row} />
    </div>
  );
}
