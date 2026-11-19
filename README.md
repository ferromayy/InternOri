# InternOri

Esqueleto base: login + Next.js + Supabase + Vercel. La lógica de negocio se construye desde cero.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS 4
- Supabase (cliente listo; schema a definir)
- Auth por cookie (`AUTH_USERNAME` / `AUTH_PASSWORD` / `AUTH_SECRET`)
- Deploy en Vercel

## Inicio rápido

```bash
cp .env.example .env.local   # completar Supabase y AUTH_*
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000) → login → `/dashboard`.

## Qué hay hoy

| Pieza | Ruta |
|-------|------|
| Login | `/login` |
| Auth API | `/api/auth/login`, `/api/auth/logout` |
| Home post-login | `/dashboard` |
| Cliente Supabase | `src/lib/supabase/` |

## Próximos pasos

1. Definir estructura de negocio y tablas en Supabase.
2. Agregar pantallas bajo `/dashboard/...` y APIs bajo `/api/...`.
