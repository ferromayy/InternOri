"use server";

import {
  checkboxOn,
  optionalNumber,
  optionalString,
  optionalUuid,
  requiredString,
} from "@/lib/gestion/form-data";
import { TIPOS_CUENTA, TIPOS_ELEMENTO } from "@/lib/gestion/catalogos";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ActionState = { error?: string } | null;

function isTipoElemento(value: string): boolean {
  return TIPOS_ELEMENTO.some((t) => t.value === value);
}

function isTipoCuenta(value: string): boolean {
  return TIPOS_CUENTA.some((t) => t.value === value);
}

function revalidateMaestros(...paths: string[]) {
  revalidatePath("/dashboard/maestros");
  for (const path of paths) revalidatePath(path);
}

// —— Elementos ————————————————————————————————————————————————

export async function saveElemento(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const nombre = requiredString(formData, "nombre");
    const tipo_elemento = requiredString(formData, "tipo_elemento");
    if (!isTipoElemento(tipo_elemento)) {
      return { error: "Tipo de elemento inválido" };
    }

    const payload = {
      nombre,
      descripcion: optionalString(formData, "descripcion"),
      tipo_elemento,
      unidad_medida_id: optionalUuid(formData, "unidad_medida_id"),
      codigo: optionalString(formData, "codigo"),
      stock_minimo: optionalNumber(formData, "stock_minimo"),
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("elemento").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros("/dashboard/maestros/elementos", `/dashboard/maestros/elementos/${id}`);
      redirect(`/dashboard/maestros/elementos/${id}?ok=1`);
    }

    const { data, error } = await supabase.from("elemento").insert(payload).select("id").single();
    if (error) return { error: error.message };
    revalidateMaestros("/dashboard/maestros/elementos");
    redirect(`/dashboard/maestros/elementos/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

// —— Proveedores ——————————————————————————————————————————————

export async function saveProveedor(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const payload = {
      nombre: requiredString(formData, "nombre"),
      cuit: optionalString(formData, "cuit"),
      email: optionalString(formData, "email"),
      telefono: optionalString(formData, "telefono"),
      direccion: optionalString(formData, "direccion"),
      notas: optionalString(formData, "notas"),
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("proveedor").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros("/dashboard/maestros/proveedores", `/dashboard/maestros/proveedores/${id}`);
      redirect(`/dashboard/maestros/proveedores/${id}?ok=1`);
    }

    const { data, error } = await supabase.from("proveedor").insert(payload).select("id").single();
    if (error) return { error: error.message };
    revalidateMaestros("/dashboard/maestros/proveedores");
    redirect(`/dashboard/maestros/proveedores/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

// —— Cuentas financieras ——————————————————————————————————————

export async function saveCuenta(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const tipo = requiredString(formData, "tipo");
    if (!isTipoCuenta(tipo)) return { error: "Tipo de cuenta inválido" };

    const payload = {
      nombre: requiredString(formData, "nombre"),
      tipo,
      moneda_id: requiredString(formData, "moneda_id"),
      alias: optionalString(formData, "alias"),
      notas: optionalString(formData, "notas"),
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("cuenta_financiera").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros("/dashboard/maestros/cuentas", `/dashboard/maestros/cuentas/${id}`);
      redirect(`/dashboard/maestros/cuentas/${id}?ok=1`);
    }

    const { data, error } = await supabase
      .from("cuenta_financiera")
      .insert(payload)
      .select("id")
      .single();
    if (error) return { error: error.message };
    revalidateMaestros("/dashboard/maestros/cuentas");
    redirect(`/dashboard/maestros/cuentas/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

// —— Ubicaciones ——————————————————————————————————————————————

export async function saveUbicacion(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const payload = {
      nombre: requiredString(formData, "nombre"),
      descripcion: optionalString(formData, "descripcion"),
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("ubicacion").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros(
        "/dashboard/maestros/ubicaciones",
        `/dashboard/maestros/ubicaciones/${id}`,
      );
      redirect(`/dashboard/maestros/ubicaciones/${id}?ok=1`);
    }

    const { data, error } = await supabase.from("ubicacion").insert(payload).select("id").single();
    if (error) return { error: error.message };
    revalidateMaestros("/dashboard/maestros/ubicaciones");
    redirect(`/dashboard/maestros/ubicaciones/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

// —— Categorías / subcategorías ———————————————————————————————

export async function saveCategoria(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const ordenRaw = optionalNumber(formData, "orden");
    const payload = {
      tipo_operacion_id: requiredString(formData, "tipo_operacion_id"),
      codigo: requiredString(formData, "codigo").toLowerCase().replace(/\s+/g, "_"),
      nombre: requiredString(formData, "nombre"),
      descripcion: optionalString(formData, "descripcion"),
      orden: ordenRaw ?? 0,
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("categoria").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros("/dashboard/maestros/categorias", `/dashboard/maestros/categorias/${id}`);
      redirect(`/dashboard/maestros/categorias/${id}?ok=1`);
    }

    const { data, error } = await supabase.from("categoria").insert(payload).select("id").single();
    if (error) return { error: error.message };
    revalidateMaestros("/dashboard/maestros/categorias");
    redirect(`/dashboard/maestros/categorias/${data.id}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

export async function saveSubcategoria(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const id = optionalString(formData, "id");
    const categoriaId = requiredString(formData, "categoria_id");
    const ordenRaw = optionalNumber(formData, "orden");
    const payload = {
      categoria_id: categoriaId,
      codigo: requiredString(formData, "codigo").toLowerCase().replace(/\s+/g, "_"),
      nombre: requiredString(formData, "nombre"),
      descripcion: optionalString(formData, "descripcion"),
      orden: ordenRaw ?? 0,
      activo: checkboxOn(formData, "activo"),
    };

    const supabase = await createClient();
    if (id) {
      const { error } = await supabase.from("subcategoria").update(payload).eq("id", id);
      if (error) return { error: error.message };
      revalidateMaestros(
        "/dashboard/maestros/categorias",
        `/dashboard/maestros/categorias/${categoriaId}`,
      );
      redirect(`/dashboard/maestros/categorias/${categoriaId}?ok=1`);
    }

    const { error } = await supabase.from("subcategoria").insert(payload);
    if (error) return { error: error.message };
    revalidateMaestros(
      "/dashboard/maestros/categorias",
      `/dashboard/maestros/categorias/${categoriaId}`,
    );
    redirect(`/dashboard/maestros/categorias/${categoriaId}?ok=1`);
  } catch (e) {
    if (isRedirectError(e)) throw e;
    return { error: e instanceof Error ? e.message : "No se pudo guardar" };
  }
}

// —— Eliminar ————————————————————————————————————————————————

export async function deleteElemento(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("elemento").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros("/dashboard/maestros/elementos");
  redirect("/dashboard/maestros/elementos");
}

export async function deleteProveedor(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("proveedor").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros("/dashboard/maestros/proveedores");
  redirect("/dashboard/maestros/proveedores");
}

export async function deleteCuenta(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("cuenta_financiera").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros("/dashboard/maestros/cuentas");
  redirect("/dashboard/maestros/cuentas");
}

export async function deleteUbicacion(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("ubicacion").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros("/dashboard/maestros/ubicaciones");
  redirect("/dashboard/maestros/ubicaciones");
}

export async function deleteCategoria(formData: FormData) {
  const id = requiredString(formData, "id");
  const supabase = await createClient();
  const { error } = await supabase.from("categoria").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros("/dashboard/maestros/categorias");
  redirect("/dashboard/maestros/categorias");
}

export async function deleteSubcategoria(formData: FormData) {
  const id = requiredString(formData, "id");
  const categoriaId = requiredString(formData, "categoria_id");
  const supabase = await createClient();
  const { error } = await supabase.from("subcategoria").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidateMaestros(
    "/dashboard/maestros/categorias",
    `/dashboard/maestros/categorias/${categoriaId}`,
  );
  redirect(`/dashboard/maestros/categorias/${categoriaId}`);
}

function isRedirectError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "digest" in e &&
    typeof (e as { digest?: unknown }).digest === "string" &&
    String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")
  );
}
