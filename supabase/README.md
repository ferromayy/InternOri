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
| `migrations/001_gestion_schema.sql` | Schema `gestion` + monedas + UoM + tipos + meta/audit | Ejecutado |
| `migrations/002_gestion_maestros.sql` | Categorías, elementos, proveedores, cuentas, ubicaciones | **Ejecutar ahora** |

## Exposed schemas (importante)

**Settings → API → Exposed schemas** → agregar `gestion` → Save.

- Hace que la **API** (y la app Next.js) puedan usar tablas de `gestion`.
- **No es un producto de pago** ni aumenta la factura: es configuración.
- Antes no hacía falta porque todo estaba en `public` (expuesto por defecto).

## Aplicar migraciones (recomendado)

Ver `docs/SUPABASE-MIGRACIONES.md`.

```bash
# .env.local → SUPABASE_DB_PASSWORD=...
npm run db:push
npm run db:status
```

Una vez: Settings → API → Exposed schemas → `gestion`.
