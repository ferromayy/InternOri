"use server";

import {
  optionalNumber,
  optionalString,
  optionalUuid,
  requiredString,
} from "@/lib/gestion/form-data";
import {
  applyAnularEffects,
  applyConfirmEffects,
} from "@/lib/gestion/efectos-operacion";
import { SESSION_COOKIE, verifySessionCookie } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ActionState = { error?: string } | null;

type LineaInput = {
  elemento_id?: string | null;
  descripcion?: string | null;
  cantidad?: number;
  unidad_medida_id?: string | null;
  precio_unitario?: number;
};

function isRedirectError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "digest" in e &&
    typeof (e as { digest?: unknown }).digest === "string" &&
    String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")
  );
}

function revalidateRegistros(...paths: string[]) {
  revalidatePath("/dashboard/registros");
  for (const path of paths) revalidatePath(path);
}

async function actorName(): Promise<string | null> {
  const cookieStore = await cookies();
  return verifySessionCookie(cookieStore.get(SESSION_COOKIE)?.value);
}

function parseLineas(formData: FormData): LineaInput[] {
  const raw = optionalString(formData, "lineas_json");
  if (!raw) return [];
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) throw new Error("Líneas inválidas");
  return parsed.map((item, index) => {
    const row = item as Record<string, unknown>;
    const cantidad = Number(row.cantidad ?? 1);
    const precio = Number(row.precio_unitario ?? 0);
    if (!Number.isFinite(cantidad) || cantidad === 0) {
      throw new Error(`Cantidad inválida en línea ${index + 1}`);
    }
    if (!Number.isFinite(precio) || precio < 0) {
      throw new Error(`Precio inválido en línea ${index + 1}`);
    }
    const elemento =
      typeof row.elemento_id === "string" && row.elemento_id ? row.elemento_id : null;
    const unidad =
      typeof row.unidad_medida_id === "string" && row.unidad_medida_id
        ? row.unidad_medida_id
        : null;
    const descripcion =
      typeof row.descripcion === "string" && row.descripcion.trim()
        ? row.descripcion.trim()
        : null;
    if (!elemento && !descripcion) {
      throw new Error(`La línea ${index + 1} necesita elemento o descripción`);
    }
    return {
      elemento_id: elemento,
      descripcion,
      cantidad,
      unidad_medida_id: unidad,
      precio_unitario: precio,
    };
  });
}

function lineasPayload(operacionId: string, lineas: LineaInput[]) {
  return lineas.map((l, orden) => {
    const cantidad = l.cantidad ?? 1;
    const precio = l.precio_unitario ?? 0;
    return {
      operacion_id: operacionId,
      elemento_id: l.elemento_id ?? null,
      descripcion: l.descripcion ?? null,
      cantidad,
      unidad_medida_id: l.unidad_medida_id ?? null,
      precio_unitario: precio,
      monto_linea: Math.round(cantidad * precio * 10000) / 10000,
      orden,
    };
  });
}

export async function saveOperacion(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const lineas = parseLineas(formData);
    const montoLineas = lineas.reduce(
      (acc, l) => acc + (l.cantidad ?? 1) * (l.precio_unitario ?? 0),
      0,
    );
    const montoHeader = optionalNumber(formData, "monto_total");
    const monto_total =
      lineas.length > 0
        ? Math.round(montoLineas * 10000) / 10000
        : (montoHeader ?? 0);

    const payload = {
      tipo_operacion_id: requiredString(formData, "tipo_operacion_id"),
      categoria_id: optionalUuid(formData, "categoria_id"),
      subcategoria_id: optionalUuid(formData, "subcategoria_id"),
      proveedor_id: optionalUuid(formData, "proveedor_id"),
      cuenta_financiera_id: optionalUuid(formData, "cuenta_financiera_id"),
      moneda_id: requiredString(formData, "moneda_id"),
      monto_total,
      tipo_cambio: optionalNumber(formData, "tipo_cambio"),
      fecha_operacion: requiredString(formData, "fecha_operacion"),
      fecha_vencimiento: optionalString(formData, "fecha_vencimiento"),
      fecha_efectiva: optionalString(formData, "fecha_efectiva"),
      codigo: optionalString(formData, "codigo"),
      notas: optionalString(formData, "notas"),
      estado: optionalString(formData, "estado") ?? "borrador",
    };

    if (
      payload.estado !== "borrador" &&
      payload.estado !== "pendiente_clasificacion"
    ) {
      // Solo se edita contenido en borrador / pendiente; confirmar/anular tienen acciones propias
      if (!id) payload.estado = "borrador";
    }

    const supabase = await createClient();
    const actor = await actorName();

    if (id) {
      const { data: existing, error: existingError } = await supabase
        .from("operacion")
        .select("id, estado")
        .eq("id", id)
        .maybeSingle();
      if (existingError || !existing) return { error: "Operación no encontrada" };
      if (existing.estado === "anulada") {
        return { error: "No se puede editar una operación anulada" };
      }
      if (existing.estado === "confirmada") {
        return { error: "Confirmada: anulá y creá otra, o dejala como está" };
      }

      const { error } = await supabase
        .from("operacion")
        .update({
          ...payload,
          estado: existing.estado === "pendiente_clasificacion"
            ? "pendiente_clasificacion"
            : "borrador",
        })
        .eq("id", id);
      if (error) return { error: error.message };

      await supabase.from("operacion_linea").delete().eq("operacion_id", id);
      if (lineas.length) {
        const { error: lineError } = await supabase
          .from("operacion_linea")
          .insert(lineasPayload(id, lineas));
        if (lineError) return { error: lineError.message };
      }

      revalidateRegistros(`/dashboard/registros/${id}`);
      redirect(`/dashboard/registros/${id}?ok=1`);
    }

    const { data, error } = await supabase
      .from("operacion")
      .insert({
        ...payload,
        estado: "borrador",
        created_by: actor,
      })
      .select("id")
      .single();
    if (error) return { error: error.message };

    if (lineas.length) {
      const { error: lineError } = await supabase
        .from("operacion_linea")
        .insert(lineasPayload(data.id, lineas));
      if (lineError) return { error: lineError.message };
    }

    revalidateRegistros();
    redirect(`/dashboard/registros/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

export async function confirmOperacion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const actor = await actorName();
  const { data, error: fetchError } = await supabase
    .from("operacion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !data) throw new Error("Operación no encontrada");
  if (data.estado !== "borrador" && data.estado !== "pendiente_clasificacion") {
    throw new Error("Solo se confirman borradores o pendientes");
  }

  const { warnings } = await applyConfirmEffects(supabase, id, actor);

  const { error } = await supabase
    .from("operacion")
    .update({
      estado: "confirmada",
      fecha_efectiva: new Date().toISOString().slice(0, 10),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  revalidateRegistros(`/dashboard/registros/${id}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard/compras");
  revalidatePath("/dashboard/inventario");
  const q = warnings.length
    ? `?ok=1&warn=${encodeURIComponent(warnings.join(" | "))}`
    : "?ok=1";
  redirect(`/dashboard/registros/${id}${q}`);
}

/** Para operaciones confirmadas con efectos pendientes (caja/compra/stock). */
export async function reaplicarEfectosOperacion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const actor = await actorName();
  const { data, error: fetchError } = await supabase
    .from("operacion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !data) throw new Error("Operación no encontrada");
  if (data.estado !== "confirmada") {
    throw new Error("Solo se reaplican efectos en operaciones confirmadas");
  }

  const { warnings } = await applyConfirmEffects(supabase, id, actor);
  revalidateRegistros(`/dashboard/registros/${id}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard/compras");
  revalidatePath("/dashboard/inventario");
  const q = warnings.length
    ? `?ok=1&warn=${encodeURIComponent(warnings.join(" | "))}`
    : "?ok=1";
  redirect(`/dashboard/registros/${id}${q}`);
}

export async function anularOperacion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { data, error: fetchError } = await supabase
    .from("operacion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !data) throw new Error("Operación no encontrada");
  if (data.estado === "anulada") throw new Error("Ya está anulada");

  await applyAnularEffects(supabase, id);

  const { error } = await supabase
    .from("operacion")
    .update({ estado: "anulada", anulado_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidateRegistros(`/dashboard/registros/${id}`);
  revalidatePath("/dashboard/finanzas");
  revalidatePath("/dashboard/compras");
  revalidatePath("/dashboard/inventario");
  redirect(`/dashboard/registros/${id}?ok=1`);
}

export async function deleteOperacion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { data, error: fetchError } = await supabase
    .from("operacion")
    .select("id, estado")
    .eq("id", id)
    .maybeSingle();
  if (fetchError || !data) throw new Error("Operación no encontrada");
  if (data.estado !== "borrador") {
    throw new Error("Solo se pueden borrar borradores. Usá anular para el resto.");
  }
  const { error } = await supabase.from("operacion").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateRegistros();
  redirect("/dashboard/registros");
}
