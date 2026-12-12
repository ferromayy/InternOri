import { ActivoForm } from "@/components/capital/ActivoForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevoActivoPage() {
  const supabase = await createClient();
  const [{ data: monedas }, { data: proveedores }] = await Promise.all([
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase.from("proveedor").select("id, nombre").eq("activo", true).order("nombre"),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/activos"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Activos
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nuevo activo</h1>
      </header>
      <ActivoForm monedas={monedas ?? []} proveedores={proveedores ?? []} />
    </div>
  );
}
