import { formatMoney } from "@/lib/gestion/operacion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function CompraDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: compra, error }, { data: lineas }, { data: recepciones }] = await Promise.all([
    supabase
      .from("compra")
      .select(
        "id, fecha, total, estado, notas, operacion_id, proveedor:proveedor_id ( nombre ), moneda:moneda_id ( codigo )",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("compra_linea")
      .select(
        "id, descripcion, cantidad, precio_unitario, monto_linea, elemento:elemento_id ( nombre ), unidad:unidad_medida_id ( codigo )",
      )
      .eq("compra_id", id)
      .order("orden"),
    supabase
      .from("recepcion")
      .select("id, fecha, anulado_at, ubicacion:ubicacion_id ( nombre )")
      .eq("compra_id", id)
      .order("fecha", { ascending: false }),
  ]);

  if (error || !compra) notFound();

  const prov = Array.isArray(compra.proveedor) ? compra.proveedor[0] : compra.proveedor;
  const mon = Array.isArray(compra.moneda) ? compra.moneda[0] : compra.moneda;
  const codigo = (mon as { codigo?: string } | null)?.codigo ?? "ARS";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          href="/dashboard/compras"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Compras
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Compra</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {(prov as { nombre?: string } | null)?.nombre ?? "Sin proveedor"} · {compra.fecha} ·{" "}
          {compra.estado.replaceAll("_", " ")}
        </p>
      </header>

      <p className="text-lg font-semibold tabular-nums">
        Total: {formatMoney(compra.total, codigo)}
      </p>

      {compra.operacion_id ? (
        <p className="text-sm">
          Origen:{" "}
          <Link
            href={`/dashboard/registros/${compra.operacion_id}`}
            className="font-medium text-sky-700 hover:underline"
          >
            ver operación
          </Link>
        </p>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Líneas</h2>
        <ul className="divide-y divide-zinc-100 rounded-2xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
          {(lineas ?? []).map((l) => {
            const el = Array.isArray(l.elemento) ? l.elemento[0] : l.elemento;
            const um = Array.isArray(l.unidad) ? l.unidad[0] : l.unidad;
            return (
              <li key={l.id} className="px-4 py-3 text-sm">
                <p className="font-medium text-zinc-900 dark:text-zinc-50">
                  {(el as { nombre?: string } | null)?.nombre ?? l.descripcion ?? "Ítem"}
                </p>
                <p className="text-zinc-500">
                  {l.cantidad} {(um as { codigo?: string } | null)?.codigo ?? ""} ×{" "}
                  {formatMoney(l.precio_unitario, codigo)} = {formatMoney(l.monto_linea, codigo)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Recepciones</h2>
        {!recepciones?.length ? (
          <p className="text-sm text-zinc-500">Sin recepciones.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {recepciones.map((r) => {
              const ub = Array.isArray(r.ubicacion) ? r.ubicacion[0] : r.ubicacion;
              return (
                <li
                  key={r.id}
                  className={`rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800 ${
                    r.anulado_at ? "opacity-50 line-through" : ""
                  }`}
                >
                  {r.fecha} · {(ub as { nombre?: string } | null)?.nombre ?? "Sin ubicación"}
                  <span className="mt-1 block text-xs text-zinc-500">
                    Ver stock en{" "}
                    <Link href="/dashboard/inventario" className="text-sky-700 hover:underline">
                      Inventario
                    </Link>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
