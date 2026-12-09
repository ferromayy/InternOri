import { formatMoney } from "@/lib/gestion/operacion";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function FinanzasPage() {
  const supabase = await createClient();

  const [{ data: cuentas }, { data: movimientos, error }] = await Promise.all([
    supabase
      .from("cuenta_financiera")
      .select("id, nombre, tipo, activo, moneda:moneda_id ( codigo )")
      .eq("activo", true)
      .order("nombre"),
    supabase
      .from("movimiento_caja")
      .select(
        "id, tipo, monto, fecha, descripcion, anulado_at, cuenta:cuenta_financiera_id ( nombre ), moneda:moneda_id ( codigo ), operacion_id",
      )
      .order("fecha", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const { data: allMovs } = await supabase
    .from("movimiento_caja")
    .select("cuenta_financiera_id, tipo, monto, anulado_at")
    .is("anulado_at", null);

  const saldoByCuenta = new Map<string, number>();
  for (const m of allMovs ?? []) {
    const prev = saldoByCuenta.get(m.cuenta_financiera_id) ?? 0;
    const delta = m.tipo === "entrada" ? Number(m.monto) : -Number(m.monto);
    saldoByCuenta.set(m.cuenta_financiera_id, prev + delta);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <Link
          href="/dashboard"
          className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-400"
        >
          ← Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Finanzas</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Saldos y movimientos de caja generados al confirmar registros.
        </p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(cuentas ?? []).map((c) => {
          const mon = Array.isArray(c.moneda) ? c.moneda[0] : c.moneda;
          const codigo = (mon as { codigo?: string } | null)?.codigo ?? "ARS";
          const saldo = saldoByCuenta.get(c.id) ?? 0;
          return (
            <div
              key={c.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                {c.nombre}
              </p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
                {formatMoney(saldo, codigo)}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{c.tipo}</p>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Últimos movimientos
        </h2>
        {error ? (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error.message}
          </p>
        ) : !movimientos?.length ? (
          <p className="rounded-xl border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
            Todavía no hay movimientos. Confirmá un registro de ingreso o egreso.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wider text-zinc-500 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Cuenta</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Monto</th>
                  <th className="px-4 py-3 font-medium">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {movimientos.map((m) => {
                  const cuenta = Array.isArray(m.cuenta) ? m.cuenta[0] : m.cuenta;
                  const mon = Array.isArray(m.moneda) ? m.moneda[0] : m.moneda;
                  return (
                    <tr
                      key={m.id}
                      className={`border-b border-zinc-100 dark:border-zinc-800 ${
                        m.anulado_at ? "opacity-50 line-through" : ""
                      }`}
                    >
                      <td className="px-4 py-3">{m.fecha}</td>
                      <td className="px-4 py-3">
                        {(cuenta as { nombre?: string } | null)?.nombre ?? "—"}
                      </td>
                      <td className="px-4 py-3 capitalize">{m.tipo}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatMoney(
                          m.monto,
                          (mon as { codigo?: string } | null)?.codigo ?? "ARS",
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                        {m.operacion_id ? (
                          <Link
                            href={`/dashboard/registros/${m.operacion_id}`}
                            className="text-sky-700 hover:underline dark:text-sky-400"
                          >
                            Ver operación
                          </Link>
                        ) : (
                          m.descripcion ?? "—"
                        )}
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
