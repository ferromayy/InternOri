import { CapitalForm } from "@/components/capital/CapitalForm";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { labelTipoCapital } from "@/lib/gestion/capital";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function CapitalDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [{ data: row, error }, { data: monedas }, { data: cuentas }] = await Promise.all([
    supabase
      .from("movimiento_capital")
      .select(
        "id, tipo, monto, moneda_id, cuenta_financiera_id, fecha, contraparte, notas, estado",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase.from("cuenta_financiera").select("id, nombre").eq("activo", true).order("nombre"),
  ]);

  if (error || !row) notFound();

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
          {labelTipoCapital(row.tipo)}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 capitalize">Estado: {row.estado}</p>
      </header>
      <SavedBanner show={ok === "1"} />
      <CapitalForm initial={row} monedas={monedas ?? []} cuentas={cuentas ?? []} />
    </div>
  );
}
