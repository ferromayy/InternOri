/** Cliente Supabase tipado de forma laxa (schema `gestion`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = {
  from: (table: string) => any;
};

async function alreadyApplied(db: Db, operacionId: string, modulo: string) {
  const { data } = await db
    .from("operacion_efecto")
    .select("id")
    .eq("operacion_id", operacionId)
    .eq("modulo", modulo)
    .eq("accion", "aplicar")
    .limit(1);
  return Boolean(data?.length);
}

async function recordEfecto(
  db: Db,
  operacionId: string,
  modulo: string,
  referenciaTipo: string,
  referenciaId: string,
  detalle: Record<string, unknown>,
) {
  const { error } = await db.from("operacion_efecto").insert({
    operacion_id: operacionId,
    modulo,
    accion: "aplicar",
    referencia_tipo: referenciaTipo,
    referencia_id: referenciaId,
    detalle,
  });
  if (error) throw new Error(`Efecto ${modulo}: ${error.message}`);
}

async function resolveCuenta(db: Db, cuentaId: string | null, monedaId: string) {
  if (cuentaId) {
    const { data } = await db
      .from("cuenta_financiera")
      .select("id, nombre, moneda_id")
      .eq("id", cuentaId)
      .eq("activo", true)
      .maybeSingle();
    if (data) return data;
  }
  const { data: sameCurrency } = await db
    .from("cuenta_financiera")
    .select("id, nombre, moneda_id")
    .eq("activo", true)
    .eq("moneda_id", monedaId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (sameCurrency) return sameCurrency;

  const { data: anyAccount } = await db
    .from("cuenta_financiera")
    .select("id, nombre, moneda_id")
    .eq("activo", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return anyAccount;
}

async function defaultUbicacion(db: Db) {
  const { data } = await db
    .from("ubicacion")
    .select("id")
    .eq("activo", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}

/**
 * Aplica efectos al confirmar:
 * - ingreso/egreso → movimiento de caja (+ pago/cobro)
 * - egreso con líneas → compra + recepción
 * - recepción → entradas de inventario (Fase 6)
 */
export async function applyConfirmEffects(
  db: Db,
  operacionId: string,
  actor: string | null,
): Promise<{ warnings: string[] }> {
  const warnings: string[] = [];

  const { data: op, error: opError } = await db
    .from("operacion")
    .select(
      "id, monto_total, moneda_id, proveedor_id, cuenta_financiera_id, fecha_operacion, fecha_vencimiento, notas, created_by, tipo_operacion:tipo_operacion_id ( codigo, nombre )",
    )
    .eq("id", operacionId)
    .maybeSingle();
  if (opError || !op) throw new Error(opError?.message ?? "Operación no encontrada");

  const tipo = Array.isArray(op.tipo_operacion) ? op.tipo_operacion[0] : op.tipo_operacion;
  const tipoCodigo = (tipo as { codigo?: string } | null)?.codigo ?? "";
  const monto = Number(op.monto_total ?? 0);
  const actorName = actor ?? op.created_by ?? null;

  const { data: lineas } = await db
    .from("operacion_linea")
    .select(
      "id, elemento_id, descripcion, cantidad, unidad_medida_id, precio_unitario, monto_linea, orden",
    )
    .eq("operacion_id", operacionId)
    .order("orden");

  // —— Finanzas —————————————————————————————————————————————
  if (
    (tipoCodigo === "ingreso" || tipoCodigo === "egreso") &&
    monto > 0 &&
    !(await alreadyApplied(db, operacionId, "finanzas"))
  ) {
    const cuenta = await resolveCuenta(db, op.cuenta_financiera_id, op.moneda_id);
    if (!cuenta) {
      warnings.push("Sin cuenta financiera activa: no se registró movimiento de caja.");
    } else {
      const movimientoTipo = tipoCodigo === "ingreso" ? "entrada" : "salida";
      const { data: mov, error: movError } = await db
        .from("movimiento_caja")
        .insert({
          cuenta_financiera_id: cuenta.id,
          operacion_id: operacionId,
          tipo: movimientoTipo,
          monto,
          moneda_id: op.moneda_id,
          fecha: op.fecha_operacion,
          descripcion: `Operación ${(tipo as { nombre?: string } | null)?.nombre ?? tipoCodigo}`,
          notas: op.notas,
          created_by: actorName,
        })
        .select("id")
        .single();
      if (movError) throw new Error(movError.message);

      const pagoTipo = tipoCodigo === "ingreso" ? "cobro" : "pago";
      const { data: pago, error: pagoError } = await db
        .from("pago")
        .insert({
          cuenta_financiera_id: cuenta.id,
          movimiento_caja_id: mov.id,
          operacion_id: operacionId,
          tipo: pagoTipo,
          monto,
          moneda_id: op.moneda_id,
          fecha: op.fecha_operacion,
          notas: op.notas,
          created_by: actorName,
        })
        .select("id")
        .single();
      if (pagoError) throw new Error(pagoError.message);

      // Obligación cancelada al instante (pagado/cobrado con la caja)
      const oblTipo = tipoCodigo === "egreso" ? "por_pagar" : "por_cobrar";
      const { data: obl, error: oblError } = await db
        .from("obligacion")
        .insert({
          operacion_id: operacionId,
          tipo: oblTipo,
          proveedor_id: op.proveedor_id,
          moneda_id: op.moneda_id,
          monto_original: monto,
          monto_pendiente: 0,
          fecha_emision: op.fecha_operacion,
          fecha_vencimiento: op.fecha_vencimiento,
          estado: "cancelada",
          notas: op.notas,
          created_by: actorName,
        })
        .select("id")
        .single();
      if (oblError) throw new Error(oblError.message);

      const { error: appError } = await db.from("pago_aplicacion").insert({
        pago_id: pago.id,
        obligacion_id: obl.id,
        monto,
      });
      if (appError) throw new Error(appError.message);

      await recordEfecto(db, operacionId, "finanzas", "movimiento_caja", mov.id, {
        movimiento_caja_id: mov.id,
        pago_id: pago.id,
        obligacion_id: obl.id,
        cuenta_financiera_id: cuenta.id,
      });
    }
  }

  // —— Compras (egresos con líneas) ——————————————————————————
  if (
    tipoCodigo === "egreso" &&
    (lineas?.length ?? 0) > 0 &&
    !(await alreadyApplied(db, operacionId, "compras"))
  ) {
    const { data: compra, error: compraError } = await db
      .from("compra")
      .insert({
        operacion_id: operacionId,
        proveedor_id: op.proveedor_id,
        moneda_id: op.moneda_id,
        fecha: op.fecha_operacion,
        total: monto,
        estado: "recibida",
        notas: op.notas,
        created_by: actorName,
      })
      .select("id")
      .single();
    if (compraError) throw new Error(compraError.message);

    const compraLineas = (lineas ?? []).map(
      (l: {
        id: string;
        elemento_id: string | null;
        descripcion: string | null;
        cantidad: number;
        unidad_medida_id: string | null;
        precio_unitario: number;
        monto_linea: number;
        orden: number;
      }) => ({
        compra_id: compra.id,
        operacion_linea_id: l.id,
        elemento_id: l.elemento_id,
        descripcion: l.descripcion,
        cantidad: l.cantidad,
        unidad_medida_id: l.unidad_medida_id,
        precio_unitario: l.precio_unitario,
        monto_linea: l.monto_linea,
        orden: l.orden,
      }),
    );
    const { data: insertedLineas, error: clError } = await db
      .from("compra_linea")
      .insert(compraLineas)
      .select("id, elemento_id, cantidad, unidad_medida_id");
    if (clError) throw new Error(clError.message);

    const ubicacionId = await defaultUbicacion(db);
    const { data: recepcion, error: recError } = await db
      .from("recepcion")
      .insert({
        compra_id: compra.id,
        operacion_id: operacionId,
        ubicacion_id: ubicacionId,
        fecha: op.fecha_operacion,
        notas: "Recepción automática al confirmar",
        created_by: actorName,
      })
      .select("id")
      .single();
    if (recError) throw new Error(recError.message);

    if (insertedLineas?.length) {
      const { error: rlError } = await db.from("recepcion_linea").insert(
        (
          insertedLineas as {
            id: string;
            elemento_id: string | null;
            cantidad: number;
            unidad_medida_id: string | null;
          }[]
        ).map((cl) => ({
          recepcion_id: recepcion.id,
          compra_linea_id: cl.id,
          elemento_id: cl.elemento_id,
          cantidad: cl.cantidad,
          unidad_medida_id: cl.unidad_medida_id,
        })),
      );
      if (rlError) throw new Error(rlError.message);
    }

    await recordEfecto(db, operacionId, "compras", "compra", compra.id, {
      compra_id: compra.id,
      recepcion_id: recepcion.id,
      ubicacion_id: ubicacionId,
    });
  }

  // —— Inventario desde recepciones ——————————————————————————
  const inv = await applyInventarioFromRecepciones(db, operacionId, actorName);
  warnings.push(...inv.warnings);

  return { warnings };
}

async function applyInventarioFromRecepciones(
  db: Db,
  operacionId: string,
  actorName: string | null,
): Promise<{ warnings: string[] }> {
  const warnings: string[] = [];
  if (await alreadyApplied(db, operacionId, "inventario")) {
    return { warnings };
  }

  const { data: recepciones } = await db
    .from("recepcion")
    .select("id, fecha, ubicacion_id, anulado_at")
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  if (!recepciones?.length) {
    return { warnings };
  }

  let movimientos = 0;
  let firstMovId: string | null = null;

  for (const rec of recepciones as {
    id: string;
    fecha: string;
    ubicacion_id: string | null;
  }[]) {
    let ubicacionId = rec.ubicacion_id;
    if (!ubicacionId) {
      ubicacionId = await defaultUbicacion(db);
    }
    if (!ubicacionId) {
      warnings.push("Sin ubicación activa: no se pudo ingresar stock.");
      continue;
    }

    const { data: rlineas } = await db
      .from("recepcion_linea")
      .select("id, elemento_id, cantidad, unidad_medida_id")
      .eq("recepcion_id", rec.id);

    for (const rl of (rlineas ?? []) as {
      id: string;
      elemento_id: string | null;
      cantidad: number;
      unidad_medida_id: string | null;
    }[]) {
      if (!rl.elemento_id) {
        warnings.push("Línea de recepción sin elemento: no suma stock.");
        continue;
      }
      const qty = Number(rl.cantidad);
      if (!Number.isFinite(qty) || qty <= 0) continue;

      const { data: mov, error } = await db
        .from("movimiento_inventario")
        .insert({
          elemento_id: rl.elemento_id,
          ubicacion_id: ubicacionId,
          tipo: "entrada",
          cantidad: qty,
          unidad_medida_id: rl.unidad_medida_id,
          operacion_id: operacionId,
          recepcion_id: rec.id,
          recepcion_linea_id: rl.id,
          fecha: rec.fecha,
          notas: "Entrada por recepción de compra",
          created_by: actorName,
        })
        .select("id")
        .single();
      if (error) throw new Error(`Inventario: ${error.message}`);
      movimientos += 1;
      if (!firstMovId) firstMovId = mov.id;
    }
  }

  if (movimientos > 0 && firstMovId) {
    await recordEfecto(db, operacionId, "inventario", "movimiento_inventario", firstMovId, {
      movimientos,
    });
  }

  return { warnings };
}

/** Anula efectos financieros/compras vinculados (sin borrar historial). */
export async function applyAnularEffects(db: Db, operacionId: string) {
  const now = new Date().toISOString();

  await db
    .from("movimiento_caja")
    .update({ anulado_at: now })
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  await db
    .from("pago")
    .update({ anulado_at: now })
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  await db
    .from("obligacion")
    .update({ estado: "anulada", anulado_at: now, monto_pendiente: 0 })
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  await db
    .from("compra")
    .update({ estado: "anulada", anulado_at: now })
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  const { data: compras } = await db
    .from("compra")
    .select("id")
    .eq("operacion_id", operacionId);
  const compraIds = ((compras ?? []) as { id: string }[]).map((c) => c.id);
  if (compraIds.length) {
    await db
      .from("recepcion")
      .update({ anulado_at: now })
      .in("compra_id", compraIds)
      .is("anulado_at", null);
  }

  await db
    .from("movimiento_inventario")
    .update({ anulado_at: now })
    .eq("operacion_id", operacionId)
    .is("anulado_at", null);

  await db.from("operacion_efecto").insert({
    operacion_id: operacionId,
    modulo: "sistema",
    accion: "anular",
    detalle: { at: now },
  });
}
