# Supabase — Orí Gestión

| Dato | Valor |
|------|--------|
| Project ref | `poznegkitpsokrsdgxvj` |
| URL | `https://poznegkitpsokrsdgxvj.supabase.co` |
| Schema de negocio | **`gestion`** |

## Scripts y migraciones

| Archivo | Uso | Estado |
|---------|-----|--------|
| `scripts/drop-legacy-inventario.sql` | Borró inventario viejo vacío | Ejecutado |
| `migrations/001_gestion_schema.sql` | Schema `gestion` + seeds | Aplicada |
| `migrations/002_gestion_maestros.sql` | Categorías, elementos, proveedores, cuentas, ubicaciones | Aplicada |
| `migrations/003_gestion_operaciones.sql` | Registro universal | Aplicada |
| `migrations/004_gestion_finanzas_compras.sql` | Caja, obligaciones, compras | Aplicada |
| `migrations/005_gestion_inventario.sql` | Lotes + movimientos | Aplicada |
| `migrations/006_gestion_produccion.sql` | Órdenes de tueste | Aplicada |
| `migrations/007_gestion_capital_activos.sql` | Capital + activos | Aplicada |
| `migrations/008_produccion_tostado_opcional.sql` | Tostado nullable hasta completar | Aplicada |

## Exposed schemas (importante)

**Settings → API → Exposed schemas** → agregar `gestion` → Save.

- Hace que la **API** (y la app Next.js) puedan usar tablas de `gestion`.
- **No es un producto de pago** ni aumenta la factura: es configuración.

## Aplicar migraciones (recomendado)

Ver `docs/SUPABASE-MIGRACIONES.md`.

```bash
# .env.local → SUPABASE_DB_PASSWORD=...
npm run db:push
npm run db:status
```
