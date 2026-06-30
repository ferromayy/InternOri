import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("v2_meta").select("key, value").eq("key", "module").maybeSingle();

  if (error) {
    const missing = error.message.includes("v2_meta") || error.code === "42P01";
    return NextResponse.json(
      {
        ok: false,
        module: "v2",
        error: error.message,
        hint: missing
          ? "Ejecutá supabase/migrations/024_v2_module.sql en el SQL Editor de Supabase."
          : undefined,
      },
      { status: missing ? 503 : 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    module: "v2",
    meta: data,
  });
}
