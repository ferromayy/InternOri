import { CuentaForm } from "@/components/maestros/CuentaForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditarCuentaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [{ data: row, error }, { data: monedas }] = await Promise.all([
    supabase
      .from("cuenta_financiera")
      .select("id, nombre, tipo, moneda_id, alias, notas, activo")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
  ]);

  if (error || !row) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/cuentas"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Cuentas
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Editar cuenta</h1>
      </header>
      <SavedBanner show={ok === "1"} />
      <CuentaForm initial={row} monedas={monedas ?? []} />
    </div>
  );
}
