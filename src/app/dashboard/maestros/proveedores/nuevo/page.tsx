import { ProveedorForm } from "@/components/maestros/ProveedorForm";
import Link from "next/link";

export default function NuevoProveedorPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/proveedores"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Proveedores
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nuevo proveedor</h1>
      </header>
      <ProveedorForm />
    </div>
  );
}
