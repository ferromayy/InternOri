import { CategoriaForm } from "@/components/maestros/CategoriaForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevaCategoriaPage() {
  const supabase = await createClient();
  const { data: tipos } = await supabase
    .from("tipo_operacion")
    .select("id, codigo, nombre")
    .eq("activo", true)
    .order("orden");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/categorias"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Categorías
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nueva categoría</h1>
      </header>
      <CategoriaForm tipos={tipos ?? []} />
    </div>
  );
}
