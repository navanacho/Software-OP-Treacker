## Why

C-14 y C-15 ya entregan el motor de exportación y el endpoint `GET /api/ops/:id/export?variante=costeo|op`, pero la SPA no expone ninguna superficie para usarlo: el usuario del MVP no puede descargar las planillas oficiales ni emitir la orden de producción para imprimir o guardar como PDF desde la tarjeta o el detalle. C-15 congeló el contrato de la vista limpia sin importes y dejó explícitamente su implementación para este change (HU-20A/HU-20B, Flujo 6).

## What Changes

- Agregar los botones **Costeo** y **OP** en la tarjeta del tablero y en el detalle de la OP; cada uno solicita su variante al endpoint existente sin generar archivos en el cliente.
- Obtener el nombre del archivo exclusivamente del `Content-Disposition` de la respuesta (`COSTEO_`/`OP_`), sin nombres hardcodeados ni exposición de rutas del servidor ni de la UNC histórica.
- Agregar una vista de impresión/PDF accesible desde el detalle que invoca `window.print()` sobre los datos operativos de `exportOp` con `incluirMargenes: false`: número de OP, plano, cliente, pieza, fecha comprometida, ruta de etapas con horas y materiales con tipo/descripción/cantidad/unidad. Sin márgenes, costos, valor hora, montos ni importes.
- Traducir fallos operativos (plantilla ausente/directorio inaccesible, 404 y 422) a mensajes genéricos y accionables, sin reintentos infinitos y sin mencionar `EXCEL_TEMPLATES_DIR`, `EXCEL_UNC_BASE`, rutas absolutas ni la ruta UNC.
- Cubrir cada comportamiento con tests de componente Vitest bajo TDD estricto: RED → GREEN → TRIANGULATE (mínimo dos casos) → REFACTOR, incluyendo dos descargas independientes, nombre de archivo, variante operativa sin márgenes y error 500.
- No modificar el backend, las plantillas `.xlsx`, el dominio, la base de datos, los documentos canónicos ni agregar autenticación, PIN o RBAC (R5). Gobernanza **BAJO**.

## Capabilities

### New Capabilities
- `descargas-y-impresion-ui`: superficie de descarga de las dos variantes desde tarjeta y detalle, resolución del nombre del archivo desde `Content-Disposition`, vista limpia de impresión sin importes y mapeo de errores operativos en el cliente.

### Modified Capabilities
- `detalle-op-ui`: levanta la exclusión deliberada de exportación del detalle y añade los accesos a **Costeo**, **OP** e **Imprimir/PDF**, conservando el resto del contrato de pestañas y derivados.
- `tablero-grilla-tarjetas`: añade los accesos a **Costeo** y **OP** dentro de cada tarjeta autocontenida, sin alterar la grilla única ni los derivados del DTO.

## Impact

- **Frontend**: nuevos componentes/hooks de la feature de exportación en `frontend/src/features/exportacion/` (según la estructura por vertical slice), integrados en `frontend/src/features/ordenes/DetalleOpPage.tsx` y `frontend/src/features/tablero/components/TarjetaOrden.tsx` con sus `*.module.css`; tests de componente junto a esos archivos.
- **Contrato consumido sin cambios**: `GET /api/ops/:id/export?variante=costeo|op`, `Content-Disposition` ya emitido por `backend/src/features/exportacion/http/` y error 500 tipado `plantilla_no_encontrada`. No se toca el endpoint, `nombreDescarga.ts`, el adaptador Excel ni las plantillas oficiales (R6).
- **Arquitectura**: patrón container/presentational; el contenedor obtiene los DTOs vía TanStack Query y el componente solo renderiza. Sin cálculo de negocio en React, sin `any`, sin importar Fastify/Prisma/`exceljs` en `domain/` (R2/R9) y sin mocks de PostgreSQL (R10).
- **Seguridad y despliegue**: sin auth/RBAC (R5); rutas relativas `/api/...` y mensajes de error que no filtran información del servidor (§Seguridad de la KB).
- **Herramientas**: OpenSpec solo por CLI (R8); validación estricta del change y de las specs al cerrar el propose.
