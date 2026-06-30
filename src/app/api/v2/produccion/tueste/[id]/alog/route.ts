import { createClient } from "@/lib/supabase/server";
import { MAX_TUESTE_ALOG_FILES } from "@/lib/v2/produccion/types";
import { NextResponse } from "next/server";

const BUCKET = "v2-tueste-alog";

function sanitizeFilename(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const form = await request.formData();
  const files = form.getAll("files").filter((v): v is File => v instanceof File);

  if (files.length < 1 || files.length > MAX_TUESTE_ALOG_FILES) {
    return NextResponse.json(
      { error: `Subí entre 1 y ${MAX_TUESTE_ALOG_FILES} archivos .alog` },
      { status: 400 },
    );
  }

  for (const f of files) {
    const lower = (f.name || "").toLowerCase();
    if (!lower.endsWith(".alog")) {
      return NextResponse.json({ error: "Solo se permiten archivos .alog" }, { status: 400 });
    }
  }

  const { data: tueste, error: tuesteErr } = await supabase
    .from("v2_tueste")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (tuesteErr) return NextResponse.json({ error: tuesteErr.message }, { status: 502 });
  if (!tueste) {
    return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
  }

  const { count: existingCount, error: countErr } = await supabase
    .from("v2_tueste_alog")
    .select("id", { count: "exact", head: true })
    .eq("tueste_id", id);

  if (countErr && countErr.code !== "42P01") {
    return NextResponse.json({ error: countErr.message }, { status: 502 });
  }

  const current = existingCount ?? 0;
  if (current + files.length > MAX_TUESTE_ALOG_FILES) {
    return NextResponse.json(
      {
        error: `Máximo ${MAX_TUESTE_ALOG_FILES} archivos .alog por tueste (ya hay ${current})`,
      },
      { status: 400 },
    );
  }

  const uploaded: { filename: string; storage_path: string }[] = [];

  for (const file of files) {
    const safeName = sanitizeFilename(file.name || "archivo.alog");
    const path = `${id}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, {
      upsert: false,
      contentType: "application/octet-stream",
    });

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 502 });
    }

    uploaded.push({ filename: file.name, storage_path: path });
  }

  const { error: insertErr } = await supabase.from("v2_tueste_alog").insert(
    uploaded.map((u) => ({
      tueste_id: id,
      filename: u.filename,
      storage_path: u.storage_path,
    })),
  );

  if (insertErr) {
    await supabase.storage.from(BUCKET).remove(uploaded.map((u) => u.storage_path));
    const missing = insertErr.code === "42P01";
    return NextResponse.json(
      {
        error: insertErr.message,
        hint: missing
          ? "Ejecutá supabase/migrations/031_v2_tueste_campos_alog.sql en Supabase."
          : undefined,
      },
      { status: missing ? 503 : 502 },
    );
  }

  return NextResponse.json({ ok: true, files: uploaded }, { status: 201 });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("v2_tueste_alog")
    .select("id, filename, storage_path, created_at")
    .eq("tueste_id", id)
    .order("created_at", { ascending: false });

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

  return NextResponse.json({ items: data ?? [] });
}
