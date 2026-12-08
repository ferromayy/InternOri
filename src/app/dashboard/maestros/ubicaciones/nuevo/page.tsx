import { UbicacionForm } from "@/components/maestros/UbicacionForm";
import Link from "next/link";

export default function NuevaUbicacionPage() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/maestros/ubicaciones"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Ubicaciones
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Nueva ubicación</h1>
      </header>
      <UbicacionForm />
    </div>
  );
}
