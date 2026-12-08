# Orí Gestión — Manual de usuario

## Acceso

1. Abrí la URL (local: `http://localhost:3000` o producción: https://intern-ori-jqco.vercel.app).
2. Ingresá usuario y contraseña.
3. Entrá al **Dashboard**.
4. Para salir: **Cerrar sesión**.

## Qué podés hacer hoy (Fases 1–4)

### Dashboard
Estado de conexión a Supabase (schema `gestion`).

### Maestros
Catálogos reutilizables:

- **Elementos** — qué cosa es (ej. `Sticker principal FRUTO-B1`)
- **Categorías / subcategorías** — clasificación del movimiento (ej. Packaging → Stickers)
- **Proveedores**, **cuentas financieras**, **ubicaciones**

En cada ficha: crear, editar, eliminar (con confirmación).

### Registros
Entrada única de operaciones (ingresos / egresos / movimientos internos):

1. **Nueva operación** → tipo, categoría, fecha, proveedor opcional.
2. **Líneas** (opcionales): elemento + cantidad + precio unitario.
3. Guardar **borrador**.
4. **Confirmar**, **Anular**, o **Eliminar** (solo borradores).

El **monto de arriba** es el total del asiento (útil sin líneas).  
Con líneas, el total se calcula con cantidad × precio de cada línea.

**Todavía** confirmar no mueve caja ni stock (Fase 5+).

## Cómo organizar packaging (ejemplo)

| Nivel | Ejemplo |
|-------|---------|
| Categoría | Packaging |
| Subcategoría | Stickers |
| Elemento | Sticker principal FRUTO-B1 / Sticker tirita FRUTO-B1 |
| Línea de registro | Ese elemento + cantidad + precio de *esa* compra |

No uses la subcategoría para el nombre del café o del SKU: eso va en el **elemento**.

## Qué viene

1. Finanzas + compras (impacto al confirmar)  
2. Inventario  
3. Producción, capital, activos, informes  

Las **ventas de productos** no van en esta primera versión.

## Notas

- Un solo usuario de acceso por ahora.
- Datos de negocio en Supabase, schema `gestion`.
