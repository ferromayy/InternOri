import { OrdenProduccionForm } from "@/components/produccion/OrdenProduccionForm";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function NuevaOrdenProduccionPage() {
  const supabase = await createClient();
  const [{ data: elementos }, { data: ubicaciones }, { data: unidades }] = await Promise.all([
    supabase
      .from("elemento")
      .select("id, nombre, tipo_elemento, unidad_medida_id, codigo")
      .eq("activo", true)
      .order("nombre"),
    supabase.from("ubicacion").select("id, nombre").eq("activo", true).order("nombre"),
    supabase.from("unidad_medida").select("id, codigo, nombre").eq("activo", true).order("codigo"),
  ]);

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <header>
        <Link
          href="/dashboard/produccion"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Producción
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Nueva orden de tueste
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Acá armás la tanda a tostar (verde + peso). El café tostado se elige al completar, cuando
          ya tengas el peso final. El ingreso del verde al depósito se hace en Registros.
        </p>
      </header>
      <OrdenProduccionForm
        elementos={elementos ?? []}
        ubicaciones={ubicaciones ?? []}
        unidades={unidades ?? []}
      />
    </div>
  );
}
