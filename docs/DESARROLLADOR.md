# InternOri v2 — Documentación para desarrolladores

InternOri es una aplicación web para gestionar compras (libro de egresos), catálogo de productos, packaging asignado y producción de café (tueste y fraccionado). La versión actual del producto es **solo el módulo v2** más login.

---

## Stack tecnológico

| Capa | Tecnología |
|------|------------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, Tailwind CSS 4 |
| Base de datos | Supabase (PostgreSQL) |
| Auth | Cookie firmada HMAC (usuario/contraseña en variables de entorno) |
| Deploy típico | Node (`npm run build` + `npm start`) o Vercel |

---

## Estructura del repositorio

```
src/
├── app/
│   ├── login/                 # Pantalla de login
│   ├── dashboard/
│   │   ├── layout.tsx         # Shell: sidebar, header, logout
│   │   ├── page.tsx           # Redirige a /dashboard/v2
│   │   └── v2/                # Pantallas del módulo
│   └── api/
│       ├── auth/              # login / logout
│       └── v2/                # API REST del módulo
├── components/
│   ├── LoginForm.tsx
│   ├── LogoutButton.tsx
│   ├── dashboard/             # Navegación lateral y móvil
│   └── v2/                    # UI por dominio (egresos, productos, producción)
└── lib/
    ├── auth.ts                # Sesión y credenciales
    ├── auth-redirect.ts       # Rutas seguras post-login
    ├── supabase/              # Cliente server/browser
    └── v2/                    # Lógica de negocio v2

supabase/
├── migrations/                # SQL versionado (024–038 = módulo v2)
└── scripts/
    ├── setup-fresh-v2.sql     # Setup completo para base NUEVA (vacía)
    └── reset-v2-only.sql      # Trunca solo tablas v2_*
```

Convención de nombres:

- Tablas: prefijo `v2_`
- Rutas UI: `/dashboard/v2/...`
- API: `/api/v2/...`
- Código compartido: `src/lib/v2/`

---

## Configuración local

### 1. Dependencias

```bash
npm install
```

### 2. Variables de entorno

Copiá `.env.example` a `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://TU_PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key

AUTH_USERNAME="usuario"
AUTH_PASSWORD="contraseña"
AUTH_SECRET=string_largo_aleatorio_para_firmar_la_cookie
```

- Las variables `AUTH_*` **no** deben tener prefijo `NEXT_PUBLIC_`.
- Sin las tres `AUTH_*`, el login no funciona (`authConfigured()` devuelve false).

### 3. Migraciones en Supabase

**Base nueva (vacía):** pegá y ejecutá `supabase/scripts/setup-fresh-v2.sql` en el SQL Editor. Es un único archivo idempotente que incluye la función `set_updated_at()` más todas las migraciones v2 en orden, y crea el bucket de storage `v2-tueste-alog`.

**Base existente:** ejecutá en orden los archivos `supabase/migrations/024_*.sql` hasta `038_*.sql`.

> Cuidado si ejecutás solo `024`–`038` sobre una base limpia: los triggers `updated_at` dependen de `public.set_updated_at()`, que se define en la migración legacy `002`. El script `setup-fresh-v2.sql` ya la incluye.

Migraciones v2 relevantes:

| # | Archivo | Contenido |
|---|---------|-----------|
| 024 | `v2_module.sql` | Tabla `v2_meta`, health check |
| 025 | `v2_registro_egresos.sql` | `v2_egreso`, `v2_egreso_cafe_verde` |
| 026 | `v2_area_negocio.sql` | Áreas de negocio |
| 027 | `v2_formato_packaging.sql` | Catálogo de formatos de packaging |
| 028 | `v2_productos_servicios.sql` | Productos/servicios + BOM |
| 029 | `v2_insumo_materia_prima.sql` | Insumos de materia prima |
| 030–031 | tueste + alog | Producción: tueste y archivos |
| 032–033 | fraccionado | Fraccionado + vínculo a producto |
| 034–035 | packaging hecho | Stock por producto; permite negativo |
| 037 | `v2_hecho_salidas.sql` | Salidas de packaging al fraccionar |
| 038 | `drop_producto_tostado_hecho.sql` | Elimina tablas de tostado por producto (obsoleto) |

Las migraciones `001–023` corresponden al módulo antiguo de inventario; la app ya no las usa, pero pueden existir en la misma base.

### 4. Desarrollo

```bash
npm run dev    # http://localhost:3000 → redirige a /dashboard/v2
npm run build
npm run start
```

Comprobá el estado de la base: `GET /api/v2/health` (o la sección “Estado de la base” en el inicio v2).

---

## Autenticación y middleware

- **Login:** `POST /api/auth/login` con `{ username, password }`.
- **Logout:** `POST /api/auth/logout`.
- **Middleware** (`src/middleware.ts`): protege todas las rutas salvo login y assets estáticos. Sin cookie válida → redirect a `/login?from=...`.
- **Cookie:** `internori_session`, firmada con HMAC-SHA256, duración 7 días.
- **Redirect seguro:** `safeRedirectPath()` en `src/lib/auth-redirect.ts` solo permite rutas bajo `/dashboard/v2`.

---

## Modelo de datos (resumen)

### Libro de egresos

- **`v2_egreso`**: cabecera común (tipo de operación, formulario, montos, `detalle` JSONB).
- **`v2_egreso_cafe_verde`**: extensión 1:1 para lotes de café verde (variedad, origen, kilos, etc.).
- **`v2_area_negocio`**, **`v2_tipo_producto`**, **`v2_formato_packaging`**: catálogos auxiliares (con soporte de valores custom en código).

Tipos de operación → formulario especializado (ver `src/lib/v2/registro-egresos/catalogos.ts`):

| Operación (ejemplos) | Formulario |
|----------------------|------------|
| Grano verde | `cafe_verde` |
| Insumos / materia prima | `insumo_productivo` |
| Capital productivo | `activo_fijo` |
| Servicios contratados | `servicio` |
| Resto | `generico` |

El packaging comprado se registra como **insumo productivo** marcando `es_packaging` y el formato en `detalle`.

### Productos y servicios

- **`v2_producto_servicio`**: catálogo (tipo `producto` | `servicio`).
- **`v2_producto_material`**: BOM por ítem (insumos comprados; no café tostado).
- **`v2_insumo_materia_prima`**: catálogo de insumos del BOM (alta vía `POST /api/v2/insumos-materia-prima` o desde la UI “Crear insumo nuevo”).
- **`v2_producto_packaging_hecho`**: unidades de packaging asignadas al producto por formato.
- **`v2_producto_packaging_salida`**: registro de salida al fraccionar.

**Separación de responsabilidades:**

| Concepto | Dónde vive | Cómo se consume |
|----------|------------|-----------------|
| Insumos BOM (bolsas, etiquetas…) | `v2_insumo_materia_prima` + `v2_producto_material` | Documentación / “por comprar”; el listado GET de insumos **no** incluye egresos `otros` ni tuestes |
| Packaging stock | Egresos `insumo_productivo` + `v2_producto_packaging_hecho` | Fraccionado descuenta por formato |
| Café tostado | `v2_tueste` (`kg_tostado_salida − Σ fraccionados`) | Fraccionado (`kg_tostado_usado`); **no** es línea de BOM |

`GET /api/v2/insumos-materia-prima` fusiona: filas de catálogo + sugeridos de `insumo_productivo` + tipos custom + egresos con `tipo_operacion = insumos_materia_prima` o `formulario = insumo_productivo`. Un egreso **Otros** (`formulario = generico`) no entra en ese merge.

### Producción

- **`v2_tueste`**: tueste vinculado a un `egreso_id` de café verde. `merma_kg` es columna generada.
- **`v2_tueste_alog`**: archivos adjuntos al perfil de tueste.
- **`v2_fraccionado`**: empaquetado; descuenta kg del tueste (suma de `kg_tostado_usado` por `tueste_id`) y unidades de packaging del producto.

**Importante — unidades:**

- En UI de pesos de café: **gramos**.
- En base de datos: **kilogramos** (`kg_*`).
- Packaging hecho: **unidades** en UI y DB.

El stock de café tostado **no** se lleva por producto: se calcula por tueste como `kg_tostado_salida − Σ fraccionados`.

---

## API v2

| Método | Ruta | Uso |
|--------|------|-----|
| GET | `/api/v2/health` | Conexión y tabla `v2_meta` |
| GET, POST | `/api/v2/registro-egresos` | Listado y alta de egresos |
| GET, PATCH, DELETE | `/api/v2/registro-egresos/[id]` | Detalle, edición y baja de egreso |
| GET | `/api/v2/areas-negocio` | Catálogo áreas |
| GET | `/api/v2/tipos-producto` | Tipos de producto |
| GET | `/api/v2/formatos-packaging` | Formatos de packaging |
| GET, POST | `/api/v2/insumos-materia-prima` | Insumos BOM |
| GET, POST | `/api/v2/productos-servicios` | Catálogo productos/servicios |
| GET, PATCH, DELETE | `/api/v2/productos-servicios/[id]` | Detalle, edición y baja de producto (reemplaza BOM en PATCH) |
| GET, POST | `/api/v2/productos-servicios/[id]/packaging-hecho` | Stock packaging por producto + salidas |
| GET | `/api/v2/packaging-hecho/disponible` | Packaging comprado (desde egresos) |
| GET, POST | `/api/v2/produccion/tueste` | Tuestes (+ `kg_tostado_actual` en listado) |
| PATCH, DELETE | `/api/v2/produccion/tueste/[id]` | Edición y baja de tueste |
| GET | `/api/v2/produccion/lotes-verde` | Lotes verdes disponibles para tueste |
| GET | `/api/v2/produccion/tuestes-disponibles` | Tuestes con kg disponibles para fraccionar |
| GET, POST | `/api/v2/produccion/fraccionado` | Fraccionado |
| PATCH, DELETE | `/api/v2/produccion/fraccionado/[id]` | Edición y baja de fraccionado (revierte packaging) |
| GET | `/api/v2/produccion/tueste-salidas` | Salidas de café tostado (vía fraccionados) |
| POST | `/api/v2/produccion/tueste/[id]/alog` | Subir archivo alog |
| GET | `/api/v2/produccion/tueste/[id]/alog/[alogId]/download` | Descargar alog |

Errores de tablas faltantes: muchas rutas devuelven **503** con `hint` indicando qué migración ejecutar (`formatSupabaseError` + `isMissingSupabaseTable`).

Respuestas **409** en deletes/edits cuando hay dependencias (ej. egreso con tuestes, tueste con fraccionados).

---

## Flujos de negocio (implementación)

### Fraccionado (`POST /api/v2/produccion/fraccionado`)

1. Valida tueste y producto activo tipo `producto`.
2. Comprueba que `kg_tostado_usado` no supere el disponible del tueste.
3. Inserta `v2_fraccionado` (esto “descuenta” el tueste).
4. Aplica packaging vía `aplicarPackagingFraccionado` (descuento + salida).
5. Si falla packaging: borra fraccionado (revierte descuento de tueste).

### Editar / eliminar fraccionado (`PATCH` / `DELETE …/fraccionado/[id]`)

- **DELETE:** `deshacerPackagingFraccionado` (borra salidas + re-incrementa packaging hecho) y luego borra el fraccionado. El stock del tueste se recupera solo (ya no suma ese `kg_tostado_usado`).
- **PATCH:** deshace packaging viejo → actualiza fila → aplica packaging nuevo; valida stock del tueste **excluyendo** el propio fraccionado.

Helpers: `src/lib/v2/produccion/fraccionado/packaging-side-effects.ts`.

### Editar / eliminar tueste (`PATCH` / `DELETE …/tueste/[id]`)

- **DELETE:** rechaza con 409 si hay fraccionados; borra archivos del bucket `v2-tueste-alog` y luego el tueste (`v2_tueste_alog` cascada en DB).
- **PATCH:** valida stock de café verde excluyendo el propio tueste; no permite `kg_tostado_salida` menor a la suma de fraccionados.

### Editar / eliminar egreso (`PATCH` / `DELETE …/registro-egresos/[id]`)

- **DELETE:** rechaza con 409 si hay tuestes (`v2_tueste.egreso_id` es RESTRICT). `v2_egreso_cafe_verde` cascada al borrar.
- **PATCH:** reusa `validateRegistroEgresoInput`; upsert de café verde; no permite pasar de `cafe_verde` a otro formulario si ya hay tuestes.
- Draft UI: `egresoToDraft()` en `src/lib/v2/registro-egresos/egreso-to-draft.ts`.

### Editar / eliminar producto (`PATCH` / `DELETE …/productos-servicios/[id]`)

- **GET:** mismo shape que el listado (materiales ordenados + packaging hecho).
- **PATCH:** `validateProductoServicioInput` → update cabecera → borra e inserta de nuevo `v2_producto_material`. No toca packaging hecho. Conflicto de código → 409.
- **DELETE:** rechaza con 409 si hay fraccionados (`v2_fraccionado.producto_id` es RESTRICT). BOM / packaging hecho / salidas de packaging caen en CASCADE.
- Draft UI: `productoToDraft()` en `src/lib/v2/productos-servicios/producto-to-draft.ts`.
- Formulario: `ProductoServicioForm` con `productoId` / `initialDraft` (POST vs PATCH).

Archivos clave (fraccionado / packaging):

- `src/app/api/v2/produccion/fraccionado/route.ts`
- `src/app/api/v2/produccion/fraccionado/[id]/route.ts`
- `src/lib/v2/productos-servicios/packaging-hecho.ts`
- `src/lib/v2/productos-servicios/hecho-salida.ts`
- `src/lib/v2/produccion/fraccionado/packaging-side-effects.ts`

### Packaging disponible

`fetchPackagingDisponible` suma cantidades de egresos `insumo_productivo` con packaging (`src/lib/v2/productos-servicios/packaging-hecho.ts`).

### Clasificación de egresos

`clasificarEgreso()` en `src/lib/v2/registro-egresos/classify.ts` elige el formulario según el tipo de operación. La UI es un wizard: general → producto → formulario especializado.

---

## UI — mapa de pantallas

| Ruta | Componente principal |
|------|----------------------|
| `/dashboard/v2` | `V2HomePanel` |
| `/dashboard/v2/registro-egresos` | `RegistroEgresosPanel` (Ver / Editar / Eliminar) |
| `/dashboard/v2/registro-egresos/nuevo` | `RegistroEgresosForm` |
| `/dashboard/v2/registro-egresos/[id]/editar` | `RegistroEgresosForm` en modo edición |
| `/dashboard/v2/productos-servicios` | `ProductosServiciosPanel` (Ver / Editar / Eliminar) |
| `/dashboard/v2/productos-servicios/nuevo` | `ProductoServicioForm` |
| `/dashboard/v2/productos-servicios/[id]/editar` | `ProductoServicioForm` en modo edición |
| `/dashboard/v2/productos-servicios/packaging-hecho` | `PackagingHechoPanel` |
| `/dashboard/v2/produccion` | `ProduccionPanel` (pestañas Tueste / Fraccionado; edit inline en el form) |

Listado de egresos (`RegistroEgresosPanel`): columna **Cantidad** visible en la planilla (además del detalle expandido).

Acciones de fila reutilizables: `src/components/v2/ui/RowActions.tsx`.

Navegación: `src/components/dashboard/DashboardNav.tsx` y `src/components/v2/productos-servicios/subnav.ts`.

---

## Supabase y RLS

Las tablas v2 usan **Row Level Security** con políticas `anon` de lectura/escritura abiertas (`using (true)`). La seguridad de la app depende del login en Next.js y de no exponer la `service_role` key en el cliente.

El cliente browser solo usa `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

---

## Scripts útiles

```bash
# Base NUEVA: pegar en SQL Editor
# supabase/scripts/setup-fresh-v2.sql

# Resetear solo datos v2 (no borra tablas legacy 001–023)
# Ejecutar en SQL Editor: supabase/scripts/reset-v2-only.sql
```

Al cambiar de proyecto Supabase: actualizá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en `.env.local` (y en Vercel si hay deploy), ejecutá `setup-fresh-v2.sql`, y reiniciá `npm run dev`.

**Vercel:** las variables `NEXT_PUBLIC_*` se **hornean en el build**. Si las cambiás en el dashboard, hace falta un **Redeploy** (o `npx vercel --prod`) para que producción apunte al proyecto nuevo.

---

## Convenciones al extender el sistema

1. **Nuevas tablas:** prefijo `v2_`, migración numerada, políticas RLS, entrada en `reset-v2-only.sql` si aplica.
2. **Nueva pantalla:** bajo `src/app/dashboard/v2/`, componente en `src/components/v2/`, lógica en `src/lib/v2/`.
3. **Nueva API:** `src/app/api/v2/.../route.ts`, validación en `lib`, respuestas con `formatSupabaseError` y hints de migración.
4. **Pesos de café:** convertir con `grToKg` / `kgToGr` en `src/lib/v2/produccion/types.ts`.
5. **Next.js 16:** revisar `node_modules/next/dist/docs/` ante APIs nuevas o deprecadas (ver `AGENTS.md`).

---

## Diagrama de flujo de stock (café y packaging)

```
Compra café verde (egreso cafe_verde)
        ↓
    Tueste (v2_tueste.kg_tostado_salida)
        ↓
    Fraccionado (kg_tostado_usado → descuenta tueste)
        ↓
    Producto terminado (referencia catálogo)

Compra packaging (egreso insumo_productivo + es_packaging)
        ↓
    Packaging en sistema (suma por formato)
        ↓
    Packaging hecho por producto (v2_producto_packaging_hecho)
        ↓
    Fraccionado (descuenta unidades + v2_producto_packaging_salida)
```

---

## Contacto y mantenimiento

Al agregar funcionalidad, actualizá este documento y `docs/MANUAL-USUARIO.md` si cambia el comportamiento visible para el usuario operativo.
