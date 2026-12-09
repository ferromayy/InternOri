# InternOri → Orí Gestión

Aplicación web de gestión (ERP) para Orí Tostadores de Café.

Se construye **por fases** sobre login + Next.js + Supabase + Vercel.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Supabase (Postgres) — proyecto `poznegkitpsokrsdgxvj`
- Schema de negocio: **`gestion`**
- Auth por cookie (`AUTH_USERNAME` / `AUTH_PASSWORD` / `AUTH_SECRET`) — un solo usuario por ahora
- Deploy: Vercel `intern-ori-jqco` → https://intern-ori-jqco.vercel.app

## Documentación

| Doc | Contenido |
|-----|-----------|
| [Manual de usuario](docs/MANUAL-USUARIO.md) | Cómo usar cada módulo |
| [Desarrollador](docs/DESARROLLADOR.md) | Setup, cuentas, fases, convenciones |
| [Arquitectura Orí Gestión](docs/ARQUITECTURA-ORI-GESTION.md) | ER, decisiones, plan |
| [Migraciones](docs/SUPABASE-MIGRACIONES.md) | `db:push` / `db:status` |
| [Supabase](supabase/README.md) | Schema `gestion`, Exposed schemas |

## Inicio rápido

```bash
cp .env.example .env.local   # Supabase, AUTH_*, DATABASE_URL o SUPABASE_DB_PASSWORD
npm install
npm run db:push              # aplica migraciones 001–006
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) → login → Dashboard.

## Estado actual (Fases 1–7)

| Área | Estado |
|------|--------|
| Login / Dashboard | Listo |
| Maestros (CRUD) | Listo |
| Registros (borrador / confirmar / anular) | Listo |
| Finanzas (caja al confirmar) | Listo |
| Compras + recepción | Listo |
| Inventario (stock) | Listo |
| Producción / tueste (merma y rendimiento) | Listo |
| Migraciones `001`–`006` | Aplicadas en Supabase |
| Capital / activos / informes | Pendiente |

**Flujo típico:** compra de verde (Registro) → stock → tueste (Producción: peso verde + peso final) → stock de tostado. Compra grande de verde y tuestes chicos son independientes.

## Cuentas

| Servicio | Dónde |
|----------|--------|
| GitHub | `ferromayy/InternOri` |
| Vercel | `ferromayy` / `intern-ori-jqco` |
| Supabase | `poznegkitpsokrsdgxvj` |

## Variables

- **Local (`.env.local`):** `NEXT_PUBLIC_SUPABASE_*`, `AUTH_*`, y `DATABASE_URL` / `SUPABASE_DB_PASSWORD` para migraciones.
- **Vercel:** solo `NEXT_PUBLIC_SUPABASE_*` + `AUTH_*`. **No** subir password de Postgres.
