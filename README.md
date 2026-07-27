# InternOri

Sistema de gestión para café: libro de egresos, catálogo de productos, packaging y producción (tueste y fraccionado).

## Documentación

- **[Manual de usuario](docs/MANUAL-USUARIO.md)** — Guía operativa (egresos, productos con editar/eliminar, packaging, tueste/fraccionado).
- **[Documentación para desarrolladores](docs/DESARROLLADOR.md)** — Arquitectura, setup, API y base de datos.

## Inicio rápido (desarrollo)

```bash
cp .env.example .env.local   # completar Supabase y AUTH_*
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) (redirige a `/dashboard/v2` tras el login).

Aplicá el schema v2 en Supabase:

- **Base nueva:** ejecutá `supabase/scripts/setup-fresh-v2.sql` en el SQL Editor.
- **Base existente:** migraciones `024`–`038` en orden.

En Vercel, tras cambiar `NEXT_PUBLIC_SUPABASE_*`, hacé **Redeploy** (esas vars se fijan en el build).

