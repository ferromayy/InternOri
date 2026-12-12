# Orí Gestión — Manual de usuario

## Acceso

Local `http://localhost:3000` · Prod https://intern-ori-jqco.vercel.app → login → Dashboard.

## Módulos (Fases 1–8)

### Maestros
Catálogos: monedas, unidades, categorías, elementos (café verde / tostado), proveedores, cuentas, ubicaciones.

### Registros
Operaciones universales (ingresos, egresos, internos). Flujo: **borrador → Confirmar → Anular**.  
Al confirmar se disparan efectos (caja, compra/recepción, stock según el tipo).

### Finanzas
Movimientos de caja y saldos por cuenta. Se alimentan al confirmar registros (y capital).

### Compras
Compras y recepción de mercadería. La recepción genera entrada de inventario.

### Inventario
Stock por elemento/ubicación. Solo cambia con movimientos (nunca a mano).

### Producción (tueste)

**Importante:** comprar verde ≠ tostar.

1. **Comprá / recibí el verde** en **Registros** (o Compras) → entra al stock.
2. **Producción → Nueva orden:** elegí el **café verde** y el **peso de la tanda**.  
   El **café tostado puede quedar en blanco** (“Todavía no tostado”) si aún no tostaste.
3. Crear la orden **no mueve stock**.
4. Cuando termines el tueste: abrí la orden → **Completar tueste**:
   - Elegí el **elemento tostado**
   - Ingresá el **peso final**
   - Ahí salen kilos de verde y **recién entra el tostado al stock**
   - Se calculan merma y rendimiento

En el listado, si aún no elegiste tostado, aparece como **pendiente**.

### Capital
Aportes, retiros y préstamos:
1. **Capital → Nuevo movimiento**
2. Tipo, monto, cuenta
3. Borrador → **Confirmar** → impacta **Finanzas** (caja)

### Activos
Bienes de uso (tostadora, molino, etc.):
1. **Activos → Nuevo activo**
2. Nombre, tipo, valor, fecha, estado

## Flujo típico café

```
Compra grande de verde (Registros) → stock verde
        ↓
Varios tuestes chicos (Producción)
  · crear orden (verde + kg; tostado opcional)
  · completar tueste (tostado + kg final) → stock tostado
```

## Qué viene
Dashboard e informes (Fase 9).
