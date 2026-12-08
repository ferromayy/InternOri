import { ElementoForm } from "@/components/maestros/ElementoForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevoElementoPage() {
  const supabase = await createClient();
  const { data: unidades } = await supabase
    .from("unidad_medida")
    .select("id, codigo, nombre")
    .eq("activo", true)
    .order("codigo");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/elementos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Elementos
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nuevo elemento</h1>
      </header>
      <ElementoForm unidades={unidades ?? []} />
    </div>
  );
}
