## 1. Límite del change y guardianes

- [x] 1.1 Confirmar que `C-15` está archivado, `openspec list --json` está vacío y que el trabajo se limita a `frontend/`; no tocar backend, `packages/domain/`, plantillas, PostgreSQL ni documentos canónicos (BAJO, R8)
- [x] 1.2 RED: escribir `frontend/src/features/exportacion/guardian.test.ts` que exija ausencia de `any`, de imports de Fastify/Prisma/`exceljs` y de clases globales nuevas en `frontend/src/global.css` (R2/R9)
- [x] 1.3 Verificar que el guardián pasa sin introducir código de producción y documentar el supuesto A1 (URL relativa same-origin; exponer `Content-Disposition` en infra si cambia el despliegue)

## 2. Mensajes de error operativo (spec `descargas-y-impresion-ui`)

- [x] 2.1 RED: test unitario que exija que 500 con `error: 'plantilla_no_encontrada'` produzca un mensaje genérico accionable, sin `message` crudo, rutas ni UNC
- [x] 2.2 RED: test unitario que exija mensajes distintos y accionables para 500 genérico/fallo de red, 404 y 422
- [x] 2.3 GREEN: implementar `mensajeErrorDescarga` como función pura y tipada en `frontend/src/features/exportacion/`
- [x] 2.4 TRIANGULATE: cubrir al menos dos casos por estado (500 tipado vs. 500 genérico; 404 vs. 422) y verificar que ningún copy contiene `EXCEL_TEMPLATES_DIR`, `EXCEL_UNC_BASE` ni `\\`
- [x] 2.5 REFACTOR: unificar la tabla de mensajes sin `any` y sin exponer el cuerpo de la respuesta al componente

## 3. Nombre del archivo desde `Content-Disposition` (spec `descargas-y-impresion-ui`)

- [x] 3.1 RED: test puro que exija `COSTEO_1871_Metalurgica.xlsx` desde `attachment; filename=\"…\"`
- [x] 3.2 RED: test puro con `filename*=UTF-8''OP_1871_Metalurgica.xlsx` como respaldo y test con cabecera ausente
- [x] 3.3 RED: test puro que rechace nombres vacíos, con `..`, `/` o `\\`
- [x] 3.4 GREEN: implementar `nombreDesdeContentDisposition` con tipos estrictos, sin React y sin depender de `numeroOp` ni cliente
- [x] 3.5 TRIANGULATE y REFACTOR: verificar en los tests que el nombre devuelto es literal del encabezado y que no existen literales `COSTEO_`/`OP_` como nombre en el frontend

## 4. Hook de descarga con `fetch` y `Blob` (spec `descargas-y-impresion-ui`)

- [x] 4.1 RED: test del hook con `vi.stubGlobal('fetch')` que exija una petición a `/api/ops/<id>/export?variante=costeo` y un clic en ancla temporal con el `download` tomado del encabezado (R6)
- [x] 4.2 RED: test para `variante=op` con nombre distinto y demostrar dos descargas independientes, sin estado compartido ni segunda petición implícita
- [x] 4.3 RED: test con 500 tipado y 500 genérico que exija `role="alert"` con el copy del mapper, sin guardar archivo y con `revokeObjectURL` llamado
- [x] 4.4 RED: test con cabecera ausente/insegura que exija error y ningún guardado; test con fallo de red que exija un solo `fetch` (sin reintentos)
- [x] 4.5 GREEN: implementar `useDescargarExportacion` en `frontend/src/features/exportacion/hooks/` con `fetch`, `response.ok`, parser, `response.blob()`, `URL.createObjectURL`, ancla temporal y `revokeObjectURL` en `finally`
- [x] 4.6 TRIANGULATE: cubrir 404 y 422 además de 500, verificando limpieza del error recién en una nueva pulsación
- [x] 4.7 REFACTOR: mantener el hook imperativo fuera de TanStack Query, sin `any` y con un solo intento por clic

## 5. Botones en tarjeta y detalle (specs `tablero-grilla-tarjetas`, `detalle-op-ui`)

- [x] 5.1 RED: test de `BotonesDescargaOp` que exija *Descargar Costeo* y *Descargar OP* como botones `type="button"` con nombres accesibles
- [x] 5.2 RED: test de `TarjetaOrden` que exija ambos accesos con el `id` de esa tarjeta, sin columnas Kanban ni slider y sin cambiar derivados
- [x] 5.3 RED: test de `DetalleOpPage` que exija los accesos junto a *Editar* y que las pestañas *Detalle* / *Análisis de Rentabilidad* sigan funcionando igual
- [x] 5.4 GREEN: implementar el componente presentacional y su `*.module.css`, y pasarse el handler desde los contenedores de tablero y detalle
- [x] 5.5 TRIANGULATE: renderizar dos tarjetas con `id` distinto y verificar que pulsar una no dispara petición ni estado de la otra
- [x] 5.6 REFACTOR: reutilizar el mismo componente en ambos lugares, sin duplicar URLs ni lógica de descarga

## 6. Vista de impresión sin importes (specs `descargas-y-impresion-ui`, `detalle-op-ui`)

- [x] 6.1 RED: test puro de `proyectarVistaImpresion` que exija `numeroOp`, `cliente`, `descripcionPieza`, `fechaEntrega`, `codigoPlano`, etapas de `comparativaPorEtapa` con `nombreEtapa`/`horasReales` y materiales con `tipo`/`descripcion`/`cantidad`/`unidad`
- [x] 6.2 RED: test con `codigoPlano: null` que exija `ID Plano: S/P`, y test que conserve el orden del DTO para etapas y materiales
- [x] 6.3 RED: test que exija que el objeto proyectado NO contenga `montoVendido`, `costoMaterialesCotizado`, `costoMaterialesReal`, `margenReal`, costos unitarios ni tasa global
- [x] 6.4 GREEN: implementar la proyección tipada en `frontend/src/features/exportacion/modeloVistaImpresion.ts`, sin calcular ni redondear derivados
- [x] 6.5 RED: test de `VistaImpresionOp` con fixture económico de valores distintivos que exija los datos operativos en el DOM y la ausencia de etiquetas/valores de importes
- [x] 6.6 RED: test con `vi.stubGlobal('print', vi.fn())` que exija exactamente una llamada a `window.print()` por clic y ninguna automática
- [x] 6.7 GREEN: implementar `VistaImpresionOp` y su `*.module.css` con `@media print`, botón fuera del área imprimible y sin clases globales
- [x] 6.8 TRIANGULATE y REFACTOR: cubrir plano `S/P`, lista vacía de etapas y material sin unidad, conservando la lista blanca de campos

## 7. Integración, verificación y cierre

- [x] 7.1 Montar `VistaImpresionOp` y *Imprimir / guardar PDF* en `DetalleOpPage` sin alterar el contrato de pestañas ni los derivados del DTO
- [x] 7.2 Verificar que no hay auth/PIN/RBAC, generación local de `.xlsx`, rutas/UNC en mensajes ni imports de Fastify/Prisma/`exceljs` (R2/R5/R6)
- [x] 7.3 Ejecutar la suite completa de Vitest del frontend y el typecheck de TypeScript del frontend; no ejecutar build (regla global del repo)
- [x] 7.4 Revisar `git status --short` para confirmar que sólo cambian archivos del frontend y los artefactos de este change
- [x] 7.5 Ejecutar `openspec validate descargas-y-impresion-ui --strict` y `openspec validate --specs --strict`, revisar `openspec status --change descargas-y-impresion-ui` y no archivar el change
