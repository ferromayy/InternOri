# Orí Gestión — Arquitectura y modelo de datos (Fase 2)

**Repo:** InternOri (esqueleto login)  
**Supabase:** `poznegkitpsokrsdgxvj`  
**Schema:** `gestion` (opción B)  
**Auth:** cookie `AUTH_*` (sin multi-usuario por ahora)  
**Prod:** https://intern-ori-jqco.vercel.app  

---

## Avance registrado

| Paso | Estado |
|------|--------|
| Esqueleto (solo login) en repo + prod | Hecho |
| Borrado tablas legacy vacías | Hecho (`drop-legacy-inventario.sql`) |
| Doc auditoría / arquitectura | Hecho |
| Migraciones `001`–`008` | Aplicadas en Supabase |
| Exposed schemas → `gestion` | Hecho |
| Fases 1–8 (UI + efectos) | Hecho |
| Fase 9 (dashboard / informes) | Pendiente |

### Por qué “Exposed schemas”

La API de Supabase solo publica schemas listados ahí. `public` viene por defecto; `gestion` hay que agregarlo una vez. **No genera cargo** en el plan.

---

## Decisiones cerradas

| Tema | Decisión |
|------|----------|
| Proyecto / DB | Reutilizar repo + Supabase actual |
| Organización tablas | Schema Postgres `gestion` |
| Alternativa descartada (por ahora) | Prefijo `ori_` en `public` |
| Legacy inventario | Eliminado |
| Multi-usuario | No en esta etapa |
| Ventas | Fuera de v1 (integración API futura) |

---

## Principios

1. **Un registro → muchos efectos.** Una `operacion` puede generar movimientos de caja, inventario, obligaciones, etc.
2. **Nada de stock sin movimiento.** El inventario solo cambia vía `movimiento_inventario`.
3. **Compra ≠ pago.** La recepción mueve stock; el pago mueve dinero.
4. **Transferencias ≠ ingreso/egreso.** Van como `movimiento_interno`.
5. **Catálogos configurables.** Categorías/subcategorías en tablas, no hardcodeadas.
6. **Anulación lógica.** `anulado_at` + reversión de efectos; no borrar historia.
7. **Monedas explícitas.** No mezclar ARS/USD sin tipo de cambio registrado.

---

## Diagrama ER (núcleo)

```mermaid
erDiagram
  tipo_operacion ||--o{ categoria : "agrupa"
  categoria ||--o{ subcategoria : "tiene"
  subcategoria ||--o{ operacion : "clasifica"
  elemento ||--o{ operacion_linea : "usa"
  unidad_medida ||--o{ elemento : "mide"
  operacion ||--o{ operacion_linea : "detalle"
  operacion ||--o{ operacion_efecto : "impactos"
  operacion ||--o{ movimiento_caja : "finanzas"
  operacion ||--o{ movimiento_inventario : "stock"
  operacion ||--o{ obligacion : "cxp_cxc"
  cuenta_financiera ||--o{ movimiento_caja : "cuenta"
  obligacion ||--o{ pago_aplicacion : "cancela"
  pago ||--o{ pago_aplicacion : "aplica"
  proveedor ||--o{ compra : "vende"
  compra ||--o{ compra_linea : "items"
  compra ||--o{ recepcion : "recibe"
  compra ||--o{ obligacion : "deuda"
  elemento ||--o{ lote : "trazable"
  lote ||--o{ movimiento_inventario : "mueve"
  ubicacion ||--o{ movimiento_inventario : "donde"
  orden_produccion ||--o{ movimiento_inventario : "consume_produce"
  elemento ||--o{ activo : "ficha"
```

---

## Tablas por dominio

### A. Sistema / utilidades

| Tabla | Rol |
|-------|-----|
| `gestion.audit_log` | Cambios relevantes (quién/cuándo/qué) — `actor` texto hasta multi-user |

### B. Maestros (Fase 3)

| Tabla | Rol |
|-------|-----|
| `moneda` | ARS, USD, … |
| `unidad_medida` | kg, g, unidad, … + factor a unidad base |
| `tipo_operacion` | ingreso / egreso / movimiento_interno |
| `categoria` | Configurable por tipo |
| `subcategoria` | Configurable por categoría |
| `elemento` | Catálogo central reutilizable |
| `proveedor` | Proveedores |
| `cuenta_financiera` | Caja, banco, billetera; moneda; saldo derivado de movimientos |
| `ubicacion` | Depósitos / ubicaciones de stock |
| `activo` | Bienes de uso (tostadora, etc.) |

### C. Registro universal (Fase 4)

| Tabla | Rol |
|-------|-----|
| `operacion` | Cabecera única (tipo, categoría, fechas, monto, estado) |
| `operacion_linea` | Ítems / elementos de la operación |
| `operacion_efecto` | Registro de qué módulos impactó (idempotencia / auditoría) |

### D. Finanzas (Fase 5)

| Tabla | Rol |
|-------|-----|
| `movimiento_caja` | Entrada/salida/transferencia en una cuenta |
| `obligacion` | CxP / CxC (pendiente, parcial, cancelada) |
| `pago` | Pago/cobro efectivo |
| `pago_aplicacion` | Permite varios pagos parciales a una obligación |

### E. Compras (Fase 5)

| Tabla | Rol |
|-------|-----|
| `compra` | Cabecera (proveedor, fechas, totales) |
| `compra_linea` | Elementos comprados |
| `recepcion` / `recepcion_linea` | Ingreso físico → genera movimientos de inventario |

### F. Inventario (Fase 6)

| Tabla | Rol |
|-------|-----|
| `lote` | Trazabilidad (café verde, etc.) |
| `movimiento_inventario` | Entrada/salida/ajuste/merma/traslado/consumo/producción |

### G. Producción (Fase 7 + ajuste `008`)

| Tabla | Rol |
|-------|-----|
| `orden_produccion` | Tueste / OP: verde → tostado, merma, rendimiento |

- Al **crear**: `elemento_verde_id` + `cantidad_verde` obligatorios; `elemento_tostado_id` **nullable** (todavía no tostado).
- Al **completar**: tostado + peso final obligatorios → merma/rendimiento + movimientos de inventario (sale verde, entra tostado).
- Crear la orden **no** mueve stock.

### H. Capital (Fase 8)

| Tabla | Rol |
|-------|-----|
| `movimiento_capital` | Aportes, retiros, préstamos (vinculable a `operacion`) |

---

## Campos clave compartidos

En casi todas las tablas de negocio:

- `id uuid pk`
- `created_at`, `updated_at`
- `created_by text` (usuario de cookie / texto libre hasta multi-user)
- `anulado_at timestamptz null`
- `notas text null`

En `operacion`:

- `codigo` interno único opcional
- `tipo_operacion_id`, `categoria_id`, `subcategoria_id` (nullable si “pendiente de clasificación”)
- `fecha_operacion`, `fecha_vencimiento`, `fecha_efectiva` (nullable según caso)
- `moneda_id`, `monto_total`, `tipo_cambio` (si aplica)
- `estado`: `borrador` | `confirmada` | `anulada` | `pendiente_clasificacion`

En `elemento`:

- nombre, descripción, categoría/subcategoría de catálogo, tipo_elemento, unidad, código, activo, stock_mínimo, `attrs jsonb` (origen, variedad, etc. según naturaleza)

---

## Exposición API Supabase (importante)

Con schema `gestion`, en el dashboard:

**Settings → API → Exposed schemas** → agregar `gestion`.

Sin eso, PostgREST no verá las tablas nuevas aunque existan en Postgres.

---

## Orden de migraciones

| Archivo | Contenido |
|---------|-----------|
| `001_gestion_schema.sql` | Crea schema, grants, `set_updated_at`, seeds mínimos (monedas, UoM, tipos) |
| `002_gestion_maestros.sql` | Tablas de maestros (Fase 3) |
| `003_gestion_operaciones.sql` | Registro universal (`operacion`, líneas, efectos) |
| `004_gestion_finanzas_compras.sql` | Caja, obligaciones, pagos, compras, recepción |
| `005_gestion_inventario.sql` | Lotes + movimientos de inventario |
| `006_gestion_produccion.sql` | Órdenes de tueste (merma / rendimiento) |
| `007_gestion_capital_activos.sql` | Movimientos de capital + bienes de uso |
| `008_produccion_tostado_opcional.sql` | `elemento_tostado_id` nullable hasta completar |
| `009+` | Informes / ajustes (Fase 9+) |

---

## Avance

1. `001`–`008` aplicadas; schema `gestion` expuesto.  
2. Fases 1–8 listas (capital, activos, tostado opcional al crear OP).  
3. Siguiente: dashboard e informes (Fase 9).
