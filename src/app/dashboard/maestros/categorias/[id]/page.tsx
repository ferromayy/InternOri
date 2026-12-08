import { CategoriaForm } from "@/components/maestros/CategoriaForm";
import { DeleteButton } from "@/components/maestros/DeleteButton";
import { SavedBanner } from "@/components/maestros/SavedBanner";
import { SubcategoriaForm } from "@/components/maestros/SubcategoriaForm";
import { deleteSubcategoria } from "@/app/dashboard/maestros/actions";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function EditarCategoriaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  const { id } = await params;
  const { ok } = await searchParams;
  const supabase = await createClient();

  const [{ data: row, error }, { data: tipos }, { data: subs }] = await Promise.all([
    supabase
      .from("categoria")
      .select("id, tipo_operacion_id, codigo, nombre, descripcion, orden, activo")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("tipo_operacion").select("id, codigo, nombre").eq("activo", true).order("orden"),
    supabase
      .from("subcategoria")
      .select("id, codigo, nombre, orden, activo")
      .eq("categoria_id", id)
      .order("orden"),
  ]);

  if (error || !row) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-8">
      <header>
        <Link
          href="/dashboard/maestros/categorias"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Categorías
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Editar categoría</h1>
      </header>
      <SavedBanner show={ok === "1"} />
      <CategoriaForm initial={row} tipos={tipos ?? []} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Subcategorías</h2>
        {!subs?.length ? (
          <p className="text-sm text-zinc-500">Todavía no hay subcategorías en esta categoría.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
            {subs.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-50">{s.nombre}</p>
                  <p className="font-mono text-xs text-zinc-500">{s.codigo}</p>
                </div>
                <DeleteButton
                  action={deleteSubcategoria}
                  id={s.id}
                  label={`la subcategoría “${s.nombre}”`}
                  hiddenFields={{ categoria_id: id }}
                />
              </li>
            ))}
          </ul>
        )}
        <SubcategoriaForm categoriaId={id} />
      </section>
    </div>
  );
}
