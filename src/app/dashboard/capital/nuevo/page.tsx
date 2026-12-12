import { CapitalForm } from "@/components/capital/CapitalForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevoCapitalPage() {
  const supabase = await createClient();
  const [{ data: monedas }, { data: cuentas }] = await Promise.all([
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase.from("cuenta_financiera").select("id, nombre").eq("activo", true).order("nombre"),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/capital"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Capital
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Nuevo movimiento de capital
        </h1>
      </header>
      <CapitalForm monedas={monedas ?? []} cuentas={cuentas ?? []} />
    </div>
  );
}
