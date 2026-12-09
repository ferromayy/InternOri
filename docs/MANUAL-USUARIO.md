# Orí Gestión — Manual de usuario

## Acceso

1. Local: `http://localhost:3000` · Prod: https://intern-ori-jqco.vercel.app  
2. Login con usuario y contraseña  
3. Dashboard → menú lateral  
4. Cerrar sesión cuando termines  

## Módulos (Fases 1–7)

### Maestros
Catálogos: elementos, categorías/subcategorías, proveedores, cuentas, ubicaciones.  
Alta / edición / eliminar.

**Tipos de elemento útiles:** café verde, café tostado, packaging, insumos.

### Registros
Entrada única de operaciones (ingresos / egresos / internos).

1. Nueva operación → tipo, categoría, cuenta, líneas opcionales  
2. Guardar borrador → **Confirmar**  
3. Al confirmar: caja (Finanzas); si hay líneas de egreso → compra + recepción + **stock**

### Finanzas
Saldos por cuenta y movimientos de caja.

### Compras
Compras/recepciones generadas al confirmar egresos con líneas.

### Inventario
Saldos por elemento y ubicación + últimos movimientos.

### Producción (tueste)
La compra de verde y el tueste son **separados**:

1. **Ingreso de verde (mucha cantidad):** Registro egreso + líneas del elemento verde → Confirmar → stock  
2. **Tueste (parte de ese stock):** Producción → Nueva orden → peso verde de *ese* batch  
3. Después del tueste: cargá el **peso final tostado**  
4. El sistema calcula merma (kg), % merma y rendimiento %  
5. Completar → sale verde del stock y entra tostado  

## Organización packaging (recordatorio)

| Nivel | Ejemplo |
|-------|---------|
| Categoría | Packaging |
| Subcategoría | Stickers |
| Elemento | Sticker principal FRUTO-B1 |
| Línea del registro | Ese elemento + cantidad + precio |

## Qué viene

Capital / activos, dashboard e informes.

## Notas

- Un solo usuario por ahora  
- Datos en Supabase, schema `gestion`  
