import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const BUCKET = "v2-tueste-alog";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; alogId: string }> },
) {
  const { id, alogId } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("v2_tueste_alog")
    .select("id, tueste_id, filename, storage_path")
    .eq("id", alogId)
    .eq("tueste_id", id)
    .maybeSingle();

  if (error) {
    const missing = error.code === "42P01";
    return NextResponse.json(
      {
        error: error.message,
        hint: missing
          ? "Ejecutá supabase/migrations/031_v2_tueste_campos_alog.sql en Supabase."
          : undefined,
      },
      { status: missing ? 503 : 502 },
    );
  }
  if (!data) return NextResponse.json({ error: "Archivo no encontrado" }, { status: 404 });

  const { data: signed, error: signErr } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(data.storage_path, 60);

  if (signErr) return NextResponse.json({ error: signErr.message }, { status: 502 });

  return NextResponse.json({ ok: true, url: signed.signedUrl, filename: data.filename });
}
