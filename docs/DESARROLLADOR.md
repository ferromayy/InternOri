# InternOri — base mínima

Proyecto limpio para arrancar de nuevo. Solo autenticación y cableado a Supabase.

## Conservado

- Login (`/login`) y middleware de sesión
- `AUTH_*` + cookie `internori_session`
- Clientes Supabase (`src/lib/supabase/client.ts`, `server.ts`)
- Dashboard vacío en `/dashboard`

## Eliminado

- Módulo v2 (egresos, productos, packaging, producción)
- APIs `/api/v2/*`
- Migraciones y scripts SQL de negocio

## Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
AUTH_USERNAME="usuario"
AUTH_PASSWORD="contraseña"
AUTH_SECRET=string_largo_aleatorio
```

Tras cambiar `NEXT_PUBLIC_*` en Vercel, hace falta Redeploy.
