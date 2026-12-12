"use server";

import {
  optionalString,
  optionalUuid,
  requiredString,
} from "@/lib/gestion/form-data";
import { calcularTueste } from "@/lib/gestion/produccion";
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

async function actorName(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifySessionCookie(cookieStore.get(SESSION_COOKIE)?.value);
}

function revalidateProduccion(...paths: string[]) {
  revalidatePath("/dashboard/produccion");
  revalidatePath("/dashboard/inventario");
  for (const p of paths) revalidatePath(p);
}

export async function saveOrdenProduccion(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const cantidadVerde = Number(
      String(requiredString(formData, "cantidad_verde")).replace(",", "."),
    );
    if (!Number.isFinite(cantidadVerde) || cantidadVerde <= 0) {
      return { error: "Cantidad verde inválida" };
    }

    const elementoTostadoId = optionalUuid(formData, "elemento_tostado_id");
    const elementoVerdeId = requiredString(formData, "elemento_verde_id");
    if (elementoTostadoId && elementoTostadoId === elementoVerdeId) {
      return { error: "Si elegís tostado, debe ser distinto del verde" };
    }

    const payload = {
      elemento_verde_id: elementoVerdeId,
      elemento_tostado_id: elementoTostadoId,
      ubicacion_id: requiredString(formData, "ubicacion_id"),
      unidad_medida_id: optionalUuid(formData, "unidad_medida_id"),
      cantidad_verde: cantidadVerde,
      fecha: requiredString(formData, "fecha"),
      codigo: optionalString(formData, "codigo"),
      notas: optionalString(formData, "notas"),
    };

    const supabase = await createClient();
    const actor = await actorName();

    if (id) {
      const { data: existing } = await supabase
        .from("orden_produccion")
        .select("id, estado")
        .eq("id", id)
        .maybeSingle();
      if (!existing) return { error: "Orden no encontrada" };
      if (existing.estado === "completada" || existing.estado === "anulada") {
        return { error: "No se puede editar una orden completada o anulada" };
      }
      const { error } = await supabase
        .from("orden_produccion")
        .update(payload)
        .eq("id", id);
      if (error) return { error: error.message };
      revalidateProduccion(`/dashboard/produccion/${id}`);
      redirect(`/dashboard/produccion/${id}?ok=1`);
    }

    const { data, error } = await supabase
      .from("orden_produccion")
      .insert({
        ...payload,
        estado: "borrador",
        created_by: actor,
      })
      .select("id")
      .single();
    if (error) return { error: error.message };
    revalidateProduccion();
    redirect(`/dashboard/produccion/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

export async function completarOrdenProduccion(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = requiredString(formData, "id");
    const cantidadTostada = Number(
      String(requiredString(formData, "cantidad_tostada")).replace(",", "."),
    );
    const fechaTueste =
      optionalString(formData, "fecha_tueste") ??
      new Date().toISOString().slice(0, 10);

    const supabase = await createClient();
    const actor = await actorName();

    const { data: op, error: fetchError } = await supabase
      .from("orden_produccion")
      .select(
        "id, estado, cantidad_verde, elemento_verde_id, elemento_tostado_id, ubicacion_id, unidad_medida_id, anulado_at",
      )
      .eq("id", id)
      .maybeSingle();
    if (fetchError || !op) return { error: "Orden no encontrada" };
    if (op.estado === "completada") return { error: "Ya está completada" };
    if (op.estado === "anulada" || op.anulado_at) {
      return { error: "La orden está anulada" };
    }

    const elementoTostadoId =
      optionalUuid(formData, "elemento_tostado_id") ?? op.elemento_tostado_id;
    if (!elementoTostadoId) {
      return { error: "Elegí el café tostado que entra al stock" };
    }
    if (elementoTostadoId === op.elemento_verde_id) {
      return { error: "El café tostado debe ser distinto del verde" };
    }

    let calc;
    try {
      calc = calcularTueste(Number(op.cantidad_verde), cantidadTostada);
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Pesos inválidos" };
    }

    // Salida de café verde
    const { error: outError } = await supabase.from("movimiento_inventario").insert({
      elemento_id: op.elemento_verde_id,
      ubicacion_id: op.ubicacion_id,
      tipo: "consumo",
      cantidad: op.cantidad_verde,
      unidad_medida_id: op.unidad_medida_id,
      orden_produccion_id: id,
      fecha: fechaTueste,
      notas: "Consumo de café verde en tueste",
      created_by: actor,
    });
    if (outError) return { error: `Stock verde: ${outError.message}` };

    // Entrada de café tostado (recién acá entra al stock)
    const { error: inError } = await supabase.from("movimiento_inventario").insert({
      elemento_id: elementoTostadoId,
      ubicacion_id: op.ubicacion_id,
      tipo: "produccion",
      cantidad: cantidadTostada,
      unidad_medida_id: op.unidad_medida_id,
      orden_produccion_id: id,
      fecha: fechaTueste,
      notas: "Entrada de café tostado",
      created_by: actor,
    });
    if (inError) return { error: `Stock tostado: ${inError.message}` };

    const { error } = await supabase
      .from("orden_produccion")
      .update({
        elemento_tostado_id: elementoTostadoId,
        cantidad_tostada: cantidadTostada,
        merma_kg: calc.mermaKg,
        merma_pct: calc.mermaPct,
        rendimiento_pct: calc.rendimientoPct,
        fecha_tueste: fechaTueste,
        estado: "completada",
      })
      .eq("id", id);
    if (error) return { error: error.message };

    revalidateProduccion(`/dashboard/produccion/${id}`);
    redirect(`/dashboard/produccion/${id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo completar" };
  }
}

export async function anularOrdenProduccion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const now = new Date().toISOString();

  const { data: op } = await supabase
    .from("orden_produccion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (!op) throw new Error("Orden no encontrada");
  if (op.estado === "anulada") throw new Error("Ya está anulada");

  if (op.estado === "completada") {
    await supabase
      .from("movimiento_inventario")
      .update({ anulado_at: now })
      .eq("orden_produccion_id", id)
      .is("anulado_at", null);
  }

  const { error } = await supabase
    .from("orden_produccion")
    .update({ estado: "anulada", anulado_at: now })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidateProduccion(`/dashboard/produccion/${id}`);
  redirect(`/dashboard/produccion/${id}?ok=1`);
}

export async function deleteOrdenProduccion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { data: op } = await supabase
    .from("orden_produccion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (!op) throw new Error("Orden no encontrada");
  if (op.estado !== "borrador") {
    throw new Error("Solo se pueden borrar borradores. Usá anular.");
  }
  const { error } = await supabase.from("orden_produccion").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateProduccion();
  redirect("/dashboard/produccion");
}
