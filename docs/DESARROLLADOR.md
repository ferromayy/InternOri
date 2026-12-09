# Orí Gestión — Documentación para desarrolladores

## Estado del proyecto

El código de negocio anterior (InternOri v2: egresos, productos, tueste, etc.) **fue eliminado del repo**.  
Quedó un esqueleto con login y cliente Supabase. Sobre eso se construye **Orí Gestión**.

| Pieza | Estado |
|-------|--------|
| Login / logout / middleware | Listo |
| Dashboard vacío `/dashboard` | Listo |
| Schema Postgres `gestion` | Aplicado (`001`–`006`) |
| Tablas legacy inventario | Borradas (`drop-legacy-inventario.sql`) |
| Maestros (CRUD UI) | Listo |
| Registros (operación universal) | Listo (Fase 4) |
| Finanzas + compras al confirmar | Listo (Fase 5) |
| Inventario (stock por recepción) | Listo (Fase 6) |
| Producción / tueste | Listo (Fase 7: merma y rendimiento) |
| UI ERP / APIs de negocio | En curso (siguiente: Fase 8 capital) |
| Multi-usuario / roles | No (por ahora) |
| Ventas | Fuera de v1 (API futura) |

---

## Decisiones técnicas cerradas

| Tema | Decisión |
|------|----------|
| Repo | Mismo: `InternOri` (no crear proyecto nuevo) |
| Hosting | Mismo Vercel: `intern-ori-jqco` |
| Supabase | Mismo proyecto: `poznegkitpsokrsdgxvj` |
| Organización de tablas | Schema **`gestion`** (no prefijo `ori_` en `public`) |
| Auth | Cookie HMAC con `AUTH_*` (1 usuario) |
| UI | Tailwind actual; sin nueva librería visual salvo charts cuando haga falta |
| Metodología | Por fases; probar cada paso |

Detalle de ER y fases: [ARQUITECTURA-ORI-GESTION.md](./ARQUITECTURA-ORI-GESTION.md).

---

## Stack

| Capa | Tecnología |
|------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Lenguaje | TypeScript |
| DB | Supabase (PostgreSQL), schema `gestion` |
| Auth app | Cookie `internori_session` firmada HMAC |
| Deploy | Vercel |

---

## Estructura del repo

```
src/
├── app/
│   ├── login/
│   ├── dashboard/          # Home post-login (vacío)
│   └── api/auth/           # login / logout
├── components/             # LoginForm, LogoutButton
├── lib/
│   ├── auth.ts
│   ├── auth-redirect.ts
│   └── supabase/           # client + server
└── middleware.ts

docs/
├── ARQUITECTURA-ORI-GESTION.md
├── DESARROLLADOR.md
└── MANUAL-USUARIO.md

supabase/
├── migrations/
│   └── 001_gestion_schema.sql
└── scripts/
    └── drop-legacy-inventario.sql
```

---

## Variables de entorno

```env
NEXT_PUBLIC_SUPABASE_URL=https://poznegkitpsokrsdgxvj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
AUTH_USERNAME="..."
AUTH_PASSWORD="..."
AUTH_SECRET=...
```

- `AUTH_*` **no** llevan `NEXT_PUBLIC_`.
- Tras cambiar `NEXT_PUBLIC_*` en Vercel → **Redeploy** (se hornean en el build).

---

## Migraciones (automatizadas)

Ver guía completa: [SUPABASE-MIGRACIONES.md](./SUPABASE-MIGRACIONES.md).

```bash
# Una vez: SUPABASE_DB_PASSWORD o DATABASE_URL en .env.local
npm run db:push     # aplica supabase/migrations/*.sql
npm run db:status   # qué falta / qué ya está
```

No hace falta pegar SQL en el chat ni en el Editor (salvo emergencia).

## Supabase: schema `gestion` y Exposed schemas

Las tablas de negocio viven en el schema **`gestion`**.

Postgres crea el schema con el SQL; la **API** (PostgREST) solo ve lo listado en  
**Project Settings → API → Exposed schemas**.

- Por defecto solo está `public` → por eso antes nunca hizo falta este paso.
- Agregar `gestion` **no cobra** (no es un add-on de pago). Solo habilita que la app lea/escriba esas tablas con la anon key.
- Sin exponerlo, las tablas existen pero la app recibe 404.

Pasos:

1. Ejecutar `supabase/migrations/001_gestion_schema.sql` en SQL Editor.
2. Settings → API → Exposed schemas → agregar `gestion` → Save.
3. En Table Editor elegir schema `gestion` y verificar `meta`, `moneda`, `unidad_medida`, `tipo_operacion`.

---

## Auth

- Login: `POST /api/auth/login`
- Logout: `POST /api/auth/logout`
- Middleware protege todo salvo login y estáticos
- Redirect post-login: `/dashboard` (`safeRedirectPath`)

---

## Plan por fases

| Fase | Contenido | Estado |
|------|-----------|--------|
| 1 | Auditoría del esqueleto | Hecha |
| 2 | ER + schema `gestion` + seeds | Hecha (`001`–`003`) |
| 3 | Maestros (CRUD elementos, categorías, …) | Hecha |
| 4 | Registro universal dinámico | Hecha (`003` + UI) |
| 5 | Finanzas + compras | Hecha (`004` + efectos al confirmar) |
| 6 | Inventario + UoM | Hecha (`005` + stock por recepción) |
| 7 | Producción | Hecha (`006` + tueste/merma) |
| 8 | Capital + activos | Pendiente |
| 9 | Dashboard e informes | Pendiente |
| 10 | Seguridad, pruebas, API ventas | Pendiente |

---

## Convenciones al extender

1. Tablas nuevas en schema **`gestion`**.
2. Migraciones numeradas en `supabase/migrations/`.
3. Pantallas bajo `src/app/dashboard/...`, lógica en `src/lib/...`, APIs en `src/app/api/...`.
4. No hardcodear categorías de negocio: van en tablas maestros.
5. Revisar `node_modules/next/dist/docs/` ante APIs Next 16 (ver `AGENTS.md`).
