# Migraciones automáticas (seguro)

Flujo recomendado: **no pegar SQL a mano** y **no compartir passwords en el chat**.

## Cómo funciona

1. Guardás la password de Postgres **solo** en `.env.local` (gitignored).
2. Corrés `npm run db:push`.
3. El script aplica, en orden, los `.sql` de `supabase/migrations/` y registra cuáles ya corrieron.

---

## Setup una sola vez

### 1. Password de la base

1. https://supabase.com/dashboard/project/poznegkitpsokrsdgxvj  
2. Abajo izquierda → **Project Settings** (engranaje)  
3. **Database**  
4. **Database password** → **Reset database password**  
5. Elegí una password y **copiala** (Supabase no suele mostrar la anterior).

Si no encontrás “Database password”, en la misma pantalla de Database buscá **Connection string** / **URI** y copiá la URI (reemplazá `[YOUR-PASSWORD]`).

### 2. Guardar en `.env.local` (solo tu Mac)

```env
SUPABASE_DB_PASSWORD="la_que_elegiste"
```

O:

```env
DATABASE_URL="postgresql://postgres:PASSWORD@db.poznegkitpsokrsdgxvj.supabase.co:5432/postgres"
```

### 3. Aplicar

```bash
npm run db:push
npm run db:status
```

Estado esperado (Fases 1–8): `001` … `008` en `[aplicada]`.

| Archivo | Nota |
|---------|------|
| `007_gestion_capital_activos.sql` | `activo` + `movimiento_capital` |
| `008_produccion_tostado_opcional.sql` | tostado nullable hasta completar tueste |

---

## Seguridad

| Sí | No |
|----|----|
| `.env.local` | Pegar password en el chat |
| `SUPABASE_DB_PASSWORD` sin `NEXT_PUBLIC_` | Subir `.env.local` a git |
| Resetear si se filtró | Ponerla en Vercel como pública |

La app web sigue usando solo la **anon key**. La password de Postgres es solo para migraciones en tu máquina.

---

## Si falla la conexión

1. Probá la **Connection string → Session mode (pooler)** de Settings → Database como `DATABASE_URL`.  
2. Confirmá que el proyecto no esté pausado.  
3. Si el firewall/red bloquea el puerto 5432, el pooler suele funcionar mejor.
