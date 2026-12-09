import { OperacionForm } from "@/components/registros/OperacionForm";
import { loadOperacionCatalogos } from "@/lib/gestion/load-catalogos";
import Link from "next/link";

export default async function NuevaOperacionPage() {
  const catalogos = await loadOperacionCatalogos();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          href="/dashboard/registros"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Registros
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Nueva operación
        </h1>
      </header>

      {catalogos.errors.length ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {catalogos.errors.join(" · ")}
        </p>
      ) : null}

      <OperacionForm
        tipos={catalogos.tipos}
        categorias={catalogos.categorias}
        subcategorias={catalogos.subcategorias}
        monedas={catalogos.monedas}
        proveedores={catalogos.proveedores}
        elementos={catalogos.elementos}
        unidades={catalogos.unidades}
        cuentas={catalogos.cuentas}
      />
    </div>
  );
}
