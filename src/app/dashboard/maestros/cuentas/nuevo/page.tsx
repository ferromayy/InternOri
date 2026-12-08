import { CuentaForm } from "@/components/maestros/CuentaForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevaCuentaPage() {
  const supabase = await createClient();
  const { data: monedas } = await supabase
    .from("moneda")
    .select("id, codigo, nombre")
    .eq("activo", true)
    .order("codigo");

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/cuentas"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Cuentas
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nueva cuenta</h1>
      </header>
      <CuentaForm monedas={monedas ?? []} />
    </div>
  );
}
