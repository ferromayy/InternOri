# InternOri — Manual de usuario

Este manual describe cómo usar InternOri en el día a día: registrar compras, armar el catálogo de productos, asignar packaging y llevar la producción de café (tueste y fraccionado).

---

## Acceso al sistema

1. Abrí la dirección web que te proporcionó tu administrador (por ejemplo `https://tu-dominio.com`).
2. Si no tenés sesión, vas a ver la pantalla **Iniciar sesión**.
3. Ingresá **usuario** y **contraseña** y pulsá **Iniciar sesión**.
4. Entrás al **Inicio v2** del sistema.

Para salir, usá **Cerrar sesión** en la esquina superior derecha.

En el celular, el menú está en el ícono ☰ (arriba a la izquierda). Ahí también hay **accesos rápidos** a formularios frecuentes.

---

## Vista general del menú

| Sección | Para qué sirve |
|---------|----------------|
| **Inicio** | Resumen y accesos directos |
| **Libro de egresos** | Ver y registrar compras y gastos |
| **Nuevo egreso** | Cargar una compra o gasto nuevo |
| **Productos y servicios** | Catálogo de lo que vendés o producís |
| **Packaging hecho** | Asignar bolsas/envases a cada producto |
| **Nuevo producto / servicio** | Alta en el catálogo |
| **Producción** | Tueste y fraccionado del café |

---

## 1. Libro de egresos

Es el registro de **todo lo que sale de plata** (compras y gastos). Cada registro pasa por tres pasos:

### Paso 1 — Datos generales

- **Tipo de operación**: elegí la categoría (por ejemplo *Grano verde*, *Insumos / materia prima*, *Gastos operativos*).
- **Descripción**, **unidad**, **cantidad** y **costos** (según el formulario).
- Completá los campos obligatorios hasta poder avanzar.

### Paso 2 — Tipo de producto

- El sistema sugiere tipos según la operación elegida.
- Podés elegir uno existente o agregar uno nuevo si hace falta.

### Paso 3 — Formulario especializado

Según el tipo de operación, verás un formulario distinto:

| Si compraste… | Formulario |
|---------------|------------|
| Café verde (con lote, origen, variedad) | Compra de café verde |
| Packaging, etiquetas, insumos de producción | Insumo productivo |
| Máquinas, equipos | Activo fijo |
| Servicios de terceros | Servicio contratado |
| Otros gastos | Registro genérico |

### Comprar café verde

Completá origen, variedad, **gramos recibidos**, precio, etc. **Productor** y **finca** son opcionales. Ese lote quedará disponible para **tueste** en Producción.

### Comprar packaging

Usá **Insumo productivo** e indicá que es packaging (bolsas, doypacks, etc.) y el **formato**. Esas unidades suman al stock de packaging “en el sistema” para después asignarlas a productos.

### Comprar un ítem que no está en la lista (ej. cadenita)

En **Formato / tipo** (packaging) o en **tipo de producto**, usá **+ Agregar … nuevo** y escribí el nombre (ej. `Cadenita`). Queda en el catálogo para la próxima.

**Importante:** si registrás la compra como **Otros**, queda como gasto genérico y **no** aparece después en la lista de materiales del producto. Para que sirva como insumo del BOM, registrala como **Insumos / materia prima** (o creá el insumo desde el producto con **+ Crear insumo nuevo**).

### Listado

En **Libro de egresos** ves el historial con búsqueda y filtros. Las columnas principales incluyen **Fecha**, **Operación**, **Descripción**, **Proveedor**, **Cantidad** (con unidad), **Monto** y **Acciones**.

En cada fila tenés:

| Acción | Qué hace |
|--------|----------|
| **Ver** | Expande el detalle del egreso |
| **Editar** | Abre el formulario con los datos cargados para modificarlos |
| **Eliminar** | Borra el egreso (pide confirmación) |

**Restricción:** no podés eliminar un egreso de café verde si ya tiene **tuestes** asociados. Primero eliminá esos tuestes en Producción.

Al editar, si el egreso tiene tuestes, tampoco podés cambiarlo de “café verde” a otro tipo de operación.

---

## 2. Productos y servicios

Acá definís **qué vendés o producís** (catálogo “Por comprar”).

### Crear un producto o servicio

1. Menú → **Nuevo producto / servicio**.
2. Elegí si es **producto** o **servicio**.
3. Nombre, código (opcional), unidad de medida, descripción.
4. **Lista de materiales (BOM)**: insumos **comprados** que lleva cada unidad (bolsas, etiquetas, stickers, cadenitas, etc.). Opcional pero recomendado.
5. Guardá.

#### Qué va (y qué no) en la lista de materiales

| Sí (BOM) | No (otro lugar) |
|----------|-----------------|
| Packaging, etiquetas, stickers, accesorios comprados | **Café tostado** |
| Insumos creados con **+ Crear insumo nuevo** | Café verde (se usa en **Tueste**) |

El café tostado **no** aparece en el desplegable del BOM a propósito: es stock de **Producción**. Se elige al **fraccionar** (tueste + producto).

### Catálogo

En **Productos y servicios** ves todos los ítems. Solo los **productos activos** aparecen al fraccionar en Producción.

En cada fila:

| Acción | Qué hace |
|--------|----------|
| **Ver** | Expande unidad, estado, descripción y BOM |
| **Editar** | Abre el formulario con los datos y materiales cargados |
| **Eliminar** | Borra el producto (pide confirmación) |

**Al eliminar un producto** también se borran su lista de materiales y el packaging hecho / salidas asociados.

**Restricción:** no podés eliminar un producto si ya tiene **fraccionados**. Primero eliminá esos fraccionados en Producción.

---

## 3. Packaging hecho

El packaging que compraste en egresos existe “en el sistema”. Acá lo **asignás a cada producto** del catálogo.

### Cómo sumar packaging a un producto

1. Entrá a **Packaging hecho**.
2. Elegí un producto en la lista de la izquierda.
3. En la tabla verás, por cada formato:
   - **En sistema**: lo comprado (egresos).
   - **En producto**: lo que ya asignaste a ese producto.
   - **Sumar**: cantidad a agregar ahora.
4. Pulsá **Sumar cantidades**.

Los números en **En producto** pueden quedar en **rojo** si son negativos (por ejemplo si fraccionaste más de lo asignado). El sistema lo permite para no frenar la operación.

### Registro de salidas (packaging)

Debajo de la tabla principal aparece **Registro de salidas**: cada vez que **fraccionás**, se registra cuántas unidades de packaging salieron de ese producto (fecha, código de fraccionado, formato, cantidad).

---

## 4. Producción

Producción tiene dos pestañas: **Tueste** y **Fraccionado**.

### 4.1 Tueste

Convertís **café verde** (de un egreso) en **café tostado**.

1. Pestaña **Tueste** → formulario **Nuevo tueste**.
2. Elegí el **lote de café verde** de origen.
3. Fecha, perfil de tueste, temperatura (si aplica).
4. **Verde (gr)** y **Tostado (gr)** — el sistema calcula la merma.
5. Opcional: subir archivos del perfil (alog).
6. **Registrar tueste**.

#### Tabla “Café ya tostado”

Muestra todos los tuestes con:

| Columna | Significado |
|---------|-------------|
| Verde (gr) | Café verde usado |
| Tostado (gr) | Café tostado obtenido |
| Merma | Diferencia y porcentaje |
| **Actual (gr)** | Lo que **todavía queda** en ese tueste (tostado − lo ya fraccionado) |
| Archivos | Perfiles alog adjuntos |
| **Acciones** | Editar o Eliminar |

#### Editar o eliminar un tueste

- **Editar:** carga el formulario de arriba con los datos del tueste. Guardá con **Guardar cambios** o **Cancelar**.
- **Eliminar:** solo si ese tueste **no tiene fraccionados**. Si ya fraccionaste, eliminá primero esos fraccionados.
- No podés bajar el tostado (gramos) por debajo de lo ya fraccionado.

#### Registro de salidas (café tostado)

Debajo del historial de tuestes, **Registro de salidas** lista cada fraccionado: cuántos gramos de café tostado salieron de cada tueste, con fecha, producto y código de fraccionado.

### 4.2 Fraccionado

Empaquetás café tostado en presentaciones (bolsas, etc.) y lo vinculás a un **producto del catálogo**.

1. Pestaña **Fraccionado** → **Nuevo fraccionado**.
2. **Tueste de origen**: solo aparecen tuestes con gramos disponibles.
3. **Producto**: del catálogo.
4. Fecha, formato/presentación (por defecto el nombre del producto).
5. **Peso por unidad (gr)** y **cantidad de unidades**.
6. **Kg tostado usado (gr)**: se calcula solo (peso × unidades); podés corregir si hubo merma al empaquetar.
7. **Registrar fraccionado**.

#### Qué pasa al guardar un fraccionado

- Se **descuentan gramos** del tueste elegido (no podés usar más de lo disponible).
- Se **descuentan unidades de packaging hecho** del producto (por cada formato que tenga asignado; puede quedar negativo).
- Quedan registros en las tablas de **salidas** (packaging y café tostado).

#### Historial de fraccionados

En la misma pestaña, la tabla **Café ya fraccionado** muestra código, fecha, producto, tueste, formato, unidades y gramos de tostado usados.

En **Acciones**:

| Acción | Qué hace |
|--------|----------|
| **Editar** | Carga el formulario de arriba con los datos; al guardar recalcula packaging y stock del tueste |
| **Eliminar** | Borra el fraccionado, **devuelve** el packaging hecho al producto y el café tostado al tueste |

Al eliminar o editar un fraccionado, el **Actual (gr)** del tueste y el packaging hecho se actualizan solos.

---

## Flujo recomendado (de punta a punta)

```
1. Registrar compra de café verde     → Libro de egresos
2. Registrar compra de packaging    → Libro de egresos (insumo productivo)
3. Crear productos en el catálogo   → Productos y servicios (BOM = envases/etiquetas)
4. Asignar packaging a productos    → Packaging hecho
5. Tostar el café verde             → Producción → Tueste
6. Fraccionar en presentaciones     → Producción → Fraccionado
   (ahí se elige el café tostado + se descuenta packaging del producto)
```

### Checklist antes de fraccionar N unidades de un producto

1. **Café tostado disponible** ≥ peso por unidad × N (mirá **Actual (gr)** en tuestes).
2. **Packaging hecho** asignado al producto (≥ N del formato que uses).
3. Materiales físicos comprados (bolsas, títulos, stickers del BOM) suficientes.
4. Producto **activo** en el catálogo.

---

## Unidades que vas a ver

| Concepto | Unidad en pantalla |
|----------|-------------------|
| Café verde, tostado, merma | **Gramos (g)** |
| Packaging | **Unidades** (bolsas, packs, etc.) |
| Productos en catálogo | La unidad que definiste (unidad, kg, etc.) |
| Cantidad en libro de egresos | La unidad del egreso (g, unidad, etc.) |

---

## Mensajes de error frecuentes

| Mensaje | Qué hacer |
|---------|-----------|
| “El tueste solo tiene X g disponibles” | Fraccioná menos gramos o elegí otro tueste. |
| “No se puede eliminar: hay X tueste(s)…” | Eliminá primero esos tuestes en Producción. |
| “No se puede eliminar: hay X fraccionado(s)…” | Eliminá primero esos fraccionados (vale para tueste o producto). |
| “Ya hay X g fraccionados… no podés bajar el tostado” | Subí el tostado o eliminá fraccionados. |
| “Falta aplicar migración…” / error 503 | Avisá al administrador: falta actualizar la base de datos. |
| “No hay tuestes con tostado disponible” | Registrá un tueste primero o revisá que no esté todo fraccionado. |
| “No hay productos activos” | Creá o activá un producto en el catálogo. |
| “Ya existe un producto con ese código” | Cambiá el código / SKU. |
| Login incorrecto | Verificá usuario y contraseña con tu administrador. |

---

## Consejos operativos

- **Actual (gr)** en tuestes te dice cuánto café tostado te queda sin empaquetar.
- Revisá **Packaging hecho** antes de fraccionar grandes lotes; si falta stock asignado, igual podés fraccionar (quedará negativo hasta que sumes packaging).
- El **café tostado no va en el BOM** del producto: se usa en Fraccionado.
- Compras en **Otros** no alimentan el catálogo de insumos del producto.
- Usá **códigos** en productos y egresos para encontrarlos más rápido en las búsquedas.
- Si cargaste mal un dato, usá **Editar** en lugar de crear otro registro; **Eliminar** solo cuando realmente no debería existir.
- En el celular, guardá en favoritos los enlaces de **Nuevo egreso** o **Producción** desde el menú ☰.

---

## Soporte técnico

Si algo no carga o ves errores de “base de datos” o “migración”, contactá a quien administra InternOri. Para cambios en catálogos, usuarios o despliegue, usá la documentación técnica en `docs/DESARROLLADOR.md`.
