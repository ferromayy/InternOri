"use server";

import {
  optionalNumber,
  optionalString,
  optionalUuid,
  requiredString,
} from "@/lib/gestion/form-data";
import { cajaTipoForCapital, TIPOS_CAPITAL } from "@/lib/gestion/capital";
import { SESSION_COOKIE, verifySessionCookie } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ActionState = { error?: string } | null;

function isRedirectError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "digest" in e &&
    typeof (e as { digest?: unknown }).digest === "string" &&
    String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

async function actorName() {
  const cookieStore = await cookies();
  return verifySessionCookie(cookieStore.get(SESSION_COOKIE)?.value);
}

function revalidateCapital(...paths: string[]) {
  revalidatePath("/dashboard/capital");
  revalidatePath("/dashboard/finanzas");
  for (const p of paths) revalidatePath(p);
}

export async function saveMovimientoCapital(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const tipo = requiredString(formData, "tipo");
    if (!TIPOS_CAPITAL.some((t) => t.value === tipo)) {
      return { error: "Tipo de movimiento inválido" };
    }
    const monto = Number(String(requiredString(formData, "monto")).replace(",", "."));
    if (!Number.isFinite(monto) || monto <= 0) return { error: "Monto inválido" };

    const payload = {
      tipo,
      monto,
      moneda_id: requiredString(formData, "moneda_id"),
      cuenta_financiera_id: optionalUuid(formData, "cuenta_financiera_id"),
      fecha: requiredString(formData, "fecha"),
      contraparte: optionalString(formData, "contraparte"),
      notas: optionalString(formData, "notas"),
    };

    const supabase = await createClient();
    const actor = await actorName();

    if (id) {
      const { data: existing } = await supabase
        .from("movimiento_capital")
        .select("id, estado")
        .eq("id", id)
        .maybeSingle();
      if (!existing) return { error: "Movimiento no encontrado" };
      if (existing.estado !== "borrador") {
        return { error: "Solo se editan borradores" };
      }
      const { error } = await supabase
        .from("movimiento_capital")
        .update(payload)
        .eq("id", id);
      if (error) return { error: error.message };
      revalidateCapital(`/dashboard/capital/${id}`);
      redirect(`/dashboard/capital/${id}?ok=1`);
    }

    const { data, error } = await supabase
      .from("movimiento_capital")
      .insert({ ...payload, estado: "borrador", created_by: actor })
      .select("id")
      .single();
    if (error) return { error: error.message };
    revalidateCapital();
    redirect(`/dashboard/capital/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

export async function confirmarMovimientoCapital(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const actor = await actorName();

  const { data: mov, error: fetchError } = await supabase
    .from("movimiento_capital")
    .select(
      "id, tipo, monto, moneda_id, cuenta_financiera_id, fecha, notas, estado, contraparte",
    )
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !mov) throw new Error("Movimiento no encontrado");
  if (mov.estado !== "borrador") throw new Error("Solo se confirman borradores");

  const cajaTipo = cajaTipoForCapital(mov.tipo);
  if (!cajaTipo) throw new Error("Tipo sin impacto de caja");

  let cuentaId = mov.cuenta_financiera_id;
  if (!cuentaId) {
    const { data: cuenta } = await supabase
      .from("cuenta_financiera")
      .select("id")
      .eq("activo", true)
      .eq("moneda_id", mov.moneda_id)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    cuentaId = cuenta?.id ?? null;
  }
  if (!cuentaId) {
    const { data: anyCuenta } = await supabase
      .from("cuenta_financiera")
      .select("id")
      .eq("activo", true)
      .order("created_at")
      .limit(1)
      .maybeSingle();
    cuentaId = anyCuenta?.id ?? null;
  }
  if (!cuentaId) throw new Error("No hay cuenta financiera activa");

  const { data: caja, error: cajaError } = await supabase
    .from("movimiento_caja")
    .insert({
      cuenta_financiera_id: cuentaId,
      tipo: cajaTipo,
      monto: mov.monto,
      moneda_id: mov.moneda_id,
      fecha: mov.fecha,
      descripcion: `Capital: ${mov.tipo}${mov.contraparte ? ` (${mov.contraparte})` : ""}`,
      notas: mov.notas,
      created_by: actor,
    })
    .select("id")
    .single();
  if (cajaError) throw new Error(cajaError.message);

  const { error } = await supabase
    .from("movimiento_capital")
    .update({
      estado: "confirmado",
      cuenta_financiera_id: cuentaId,
      movimiento_caja_id: caja.id,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidateCapital(`/dashboard/capital/${id}`);
  redirect(`/dashboard/capital/${id}?ok=1`);
}

export async function anularMovimientoCapital(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: mov } = await supabase
    .from("movimiento_capital")
    .select("id, estado, movimiento_caja_id")
    .eq("id", id)
    .maybeSingle();
  if (!mov) throw new Error("Movimiento no encontrado");
  if (mov.estado === "anulado") throw new Error("Ya está anulado");

  if (mov.movimiento_caja_id) {
    await supabase
      .from("movimiento_caja")
      .update({ anulado_at: now })
      .eq("id", mov.movimiento_caja_id)
      .is("anulado_at", null);
  }

  const { error } = await supabase
    .from("movimiento_capital")
    .update({ estado: "anulado", anulado_at: now })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidateCapital(`/dashboard/capital/${id}`);
  redirect(`/dashboard/capital/${id}?ok=1`);
}

export async function deleteMovimientoCapital(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { data: mov } = await supabase
    .from("movimiento_capital")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (!mov) throw new Error("Movimiento no encontrado");
  if (mov.estado !== "borrador") {
    throw new Error("Solo se borran borradores. Usá anular.");
  }
  const { error } = await supabase.from("movimiento_capital").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateCapital();
  redirect("/dashboard/capital");
}

// —— Activos ————————————————————————————————————————————————

export async function saveActivo(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const payload = {
      nombre: requiredString(formData, "nombre"),
      codigo: optionalString(formData, "codigo"),
      tipo: requiredString(formData, "tipo"),
      descripcion: optionalString(formData, "descripcion"),
      fecha_adquisicion: optionalString(formData, "fecha_adquisicion"),
      valor_adquisicion: optionalNumber(formData, "valor_adquisicion"),
      moneda_id: optionalUuid(formData, "moneda_id"),
      proveedor_id: optionalUuid(formData, "proveedor_id"),
      ubicacion_texto: optionalString(formData, "ubicacion_texto"),
      estado: optionalString(formData, "estado") ?? "en_uso",
      notas: optionalString(formData, "notas"),
    };

    const supabase = await createClient();
    const actor = await actorName();

    if (id) {
      const { error } = await supabase.from("activo").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidatePath("/dashboard/activos");
      revalidatePath(`/dashboard/activos/${id}`);
      redirect(`/dashboard/activos/${id}?ok=1`);
    }

    const { data, error } = await supabase
      .from("activo")
      .insert({ ...payload, created_by: actor })
      .select("id")
      .single();
    if (error) return { error: error.message };
    revalidatePath("/dashboard/activos");
    redirect(`/dashboard/activos/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

export async function deleteActivo(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("activo").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/activos");
  redirect("/dashboard/activos");
}
