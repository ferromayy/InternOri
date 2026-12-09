import { createClient } from "@/lib/supabase/server";

/** Catálogos necesarios para el formulario de operaciones. */
export async function loadOperacionCatalogos() {
  const supabase = await createClient();
  const [
    tipos,
    categorias,
    subcategorias,
    monedas,
    proveedores,
    elementos,
    unidades,
    cuentas,
  ] = await Promise.all([
    supabase.from("tipo_operacion").select("id, codigo, nombre").eq("activo", true).order("orden"),
    supabase
      .from("categoria")
      .select("id, codigo, nombre, tipo_operacion_id")
      .eq("activo", true)
      .order("orden"),
    supabase
      .from("subcategoria")
      .select("id, codigo, nombre, categoria_id")
      .eq("activo", true)
      .order("orden"),
    supabase.from("moneda").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase.from("proveedor").select("id, nombre").eq("activo", true).order("nombre"),
    supabase
      .from("elemento")
      .select("id, nombre, tipo_elemento, unidad_medida_id")
      .eq("activo", true)
      .order("nombre"),
    supabase.from("unidad_medida").select("id, codigo, nombre").eq("activo", true).order("codigo"),
    supabase
      .from("cuenta_financiera")
      .select("id, nombre, moneda_id, tipo")
      .eq("activo", true)
      .order("nombre"),
  ]);

  return {
    tipos: tipos.data ?? [],
    categorias: categorias.data ?? [],
    subcategorias: subcategorias.data ?? [],
    monedas: monedas.data ?? [],
    proveedores: proveedores.data ?? [],
    elementos: elementos.data ?? [],
    unidades: unidades.data ?? [],
    cuentas: cuentas.data ?? [],
    errors: [
      tipos.error,
      categorias.error,
      subcategorias.error,
      monedas.error,
      proveedores.error,
      elementos.error,
      unidades.error,
      cuentas.error,
    ]
      .filter(Boolean)
      .map((e) => e!.message),
  };
}
