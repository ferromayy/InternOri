import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

type StockKey = string;

function signedQty(tipo: string, cantidad: number) {
  if (tipo === "entrada" || tipo === "produccion" || tipo === "ajuste") return cantidad;
  return -cantidad;
}

export default async function InventarioPage() {
  const supabase = await createClient();

  const [{ data: movimientos, error }, { data: ubicaciones }] = await Promise.all([
    supabase
      .from("movimiento_inventario")
      .select(
        "id, tipo, cantidad, fecha, anulado_at, elemento_id, ubicacion_id, elemento:elemento_id ( nombre, codigo ), ubicacion:ubicacion_id ( nombre ), unidad:unidad_medida_id ( codigo )",
      )
      .is("anulado_at", null)
      .order("fecha", { ascending: false })
      .limit(200),
    supabase.from("ubicacion").select("id, nombre").eq("activo", true).order("nombre"),
  ]);

  const stockMap = new Map<
    StockKey,
    {
      elemento_id: string;
      ubicacion_id: string;
      nombre: string;
      ubicacion: string;
      unidad: string;
      cantidad: number;
    }
  >();

  for (const m of movimientos ?? []) {
    if (!m.elemento_id || !m.ubicacion_id) continue;
    const el = Array.isArray(m.elemento) ? m.elemento[0] : m.elemento;
    const ub = Array.isArray(m.ubicacion) ? m.ubicacion[0] : m.ubicacion;
    const um = Array.isArray(m.unidad) ? m.unidad[0] : m.unidad;
    const key = `${m.elemento_id}:${m.ubicacion_id}`;
    const prev = stockMap.get(key);
    const delta = signedQty(m.tipo, Number(m.cantidad));
    if (prev) {
      prev.cantidad += delta;
    } else {
      stockMap.set(key, {
        elemento_id: m.elemento_id,
        ubicacion_id: m.ubicacion_id,
        nombre: (el as { nombre?: string } | null)?.nombre ?? "Elemento",
        ubicacion: (ub as { nombre?: string } | null)?.nombre ?? "—",
        unidad: (um as { codigo?: string } | null)?.codigo ?? "",
        cantidad: delta,
      });
    }
  }

  const stock = [...stockMap.values()]
    .filter((s) => Math.abs(s.cantidad) > 1e-9)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  const recientes = (movimientos ?? []).slice(0, 30);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Inventario</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Stock por elemento y ubicación. Las entradas salen de las recepciones al confirmar
          compras.
        </p>
      </header>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error.message}
        </p>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Saldos</h2>
        {!stock.length ? (
          <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
            Sin stock todavía. Confirmá un egreso con líneas (o completá efectos pendientes).
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Elemento</th>
                  <th className="px-4 py-3 font-medium">Ubicación</th>
                  <th className="px-4 py-3 font-medium">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {stock.map((s) => (
                  <tr
                    key={`${s.elemento_id}:${s.ubicacion_id}`}
                    className="border-b border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-50">
                      {s.nombre}
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{s.ubicacion}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.cantidad.toLocaleString("es-AR", { maximumFractionDigits: 4 })}{" "}
                      <span className="text-xs text-zinc-500">{s.unidad}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {(ubicaciones?.length ?? 0) > 0 ? (
          <p className="text-xs text-zinc-500">
            Ubicaciones activas: {ubicaciones!.map((u) => u.nombre).join(", ")}
          </p>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Últimos movimientos
        </h2>
        {!recientes.length ? (
          <p className="text-sm text-zinc-500">Sin movimientos.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Elemento</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Cantidad</th>
                  <th className="px-4 py-3 font-medium">Ubicación</th>
                </tr>
              </thead>
              <tbody>
                {recientes.map((m) => {
                  const el = Array.isArray(m.elemento) ? m.elemento[0] : m.elemento;
                  const ub = Array.isArray(m.ubicacion) ? m.ubicacion[0] : m.ubicacion;
                  const um = Array.isArray(m.unidad) ? m.unidad[0] : m.unidad;
                  return (
                    <tr key={m.id} className="border-b border-zinc-100 dark:border-zinc-800">
                      <td className="px-4 py-3">{m.fecha}</td>
                      <td className="px-4 py-3">
                        {(el as { nombre?: string } | null)?.nombre ?? "—"}
                      </td>
                      <td className="px-4 py-3 capitalize">{m.tipo}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {Number(m.cantidad).toLocaleString("es-AR", {
                          maximumFractionDigits: 4,
                        })}{" "}
                        <span className="text-xs text-zinc-500">
                          {(um as { codigo?: string } | null)?.codigo ?? ""}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {(ub as { nombre?: string } | null)?.nombre ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
