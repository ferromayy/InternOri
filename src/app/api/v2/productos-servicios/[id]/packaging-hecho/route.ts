import { createClient } from "@/lib/supabase/server";
import { formatSupabaseError, isMissingSupabaseTable } from "@/lib/supabase/format-error";
import { incrementarPackagingHecho } from "@/lib/v2/productos-servicios/packaging-hecho";
import { NextResponse } from "next/server";

const MIGRATION_HINT =
  "Ejecutá supabase/migrations/034_v2_producto_packaging_hecho.sql en Supabase.";

const SELECT = `
  id,
  formato_packaging_id,
  formato,
  cantidad,
  v2_formato_packaging ( id, nombre )
`;

const SALIDAS_SELECT = `
  id,
  formato,
  cantidad,
  created_at,
  v2_fraccionado ( codigo, fecha_fraccionado )
`;

function parseIncrementos(body: unknown):
  | { ok: true; data: { formato: string; cantidad: number }[] }
  | { ok: false; error: string } {
  if (!body || typeof body !== "object") return { ok: false, error: "Datos inválidos" };
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.incrementos)) return { ok: false, error: "Faltan incrementos" };

  const lines: { formato: string; cantidad: number }[] = [];
  for (let i = 0; i < b.incrementos.length; i++) {
    const row = b.incrementos[i];
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const formato = typeof r.formato === "string" ? r.formato.trim() : "";
    const raw = r.cantidad;
    const cantidad =
      typeof raw === "number"
        ? raw
        : Number(String(raw ?? "").replace(",", "."));
    if (!formato && (!Number.isFinite(cantidad) || cantidad <= 0)) continue;
    if (!formato) return { ok: false, error: `Línea ${i + 1}: elegí el formato` };
    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      return { ok: false, error: `Línea ${i + 1}: cantidad inválida` };
    }
    lines.push({ formato, cantidad });
  }

  if (lines.length === 0) return { ok: false, error: "Indicá al menos una cantidad a sumar" };
  return { ok: true, data: lines };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: producto, error: productoError } = await supabase
    .from("v2_producto_servicio")
    .select("id, nombre, tipo, codigo, unidad_medida")
    .eq("id", id)
    .maybeSingle();

  if (productoError) {
    return NextResponse.json({ error: productoError.message }, { status: 502 });
  }
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  }

  const { data: lineas, error } = await supabase
    .from("v2_producto_packaging_hecho")
    .select(SELECT)
    .eq("producto_id", id)
    .order("formato", { ascending: true });

  if (error) {
    const formatted = formatSupabaseError(error, { missingTableHint: MIGRATION_HINT });
    const missing = isMissingSupabaseTable(error, "v2_producto_packaging_hecho");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  const { data: salidas, error: salidasError } = await supabase
    .from("v2_producto_packaging_salida")
    .select(SALIDAS_SELECT)
    .eq("producto_id", id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (salidasError && !isMissingSupabaseTable(salidasError, "v2_producto_packaging_salida")) {
    return NextResponse.json({ error: salidasError.message }, { status: 502 });
  }

  return NextResponse.json({ producto, lineas: lineas ?? [], salidas: salidas ?? [] });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = parseIncrementos(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: producto, error: productoError } = await supabase
    .from("v2_producto_servicio")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (productoError) {
    return NextResponse.json({ error: productoError.message }, { status: 502 });
  }
  if (!producto) {
    return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  }

  const result = await incrementarPackagingHecho(supabase, id, parsed.data);
  if (!result.ok) {
    const formatted = formatSupabaseError(
      { message: result.error },
      { missingTableHint: MIGRATION_HINT },
    );
    const missing = isMissingSupabaseTable({ message: result.error }, "v2_producto_packaging_hecho");
    return NextResponse.json(formatted, { status: missing ? 503 : 502 });
  }

  return NextResponse.json({ ok: true });
}
