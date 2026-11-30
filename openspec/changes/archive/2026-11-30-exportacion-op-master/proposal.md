## Why

C-14 dejó operativa la variante económica con parche OOXML quirúrgico, caso de uso y endpoint, y C-13 cerró GATE 11 con la checklist firmada por Velco; sin embargo la variante operativa de `exportOp` no existe, HU-20B no puede verificarse y el camino crítico `C-14 → C-15 → C-16` queda detenido. El inventario real de `A - OP-MASTER.xlsx` ya confirmó `O7` como celda maestra del plano y `J7:N8` como `PC N°:`, por lo que el MAP puede definirse sobre evidencia y no sobre supuestos.

## What Changes

- Extender el único modelo semántico `construirModeloPlanilla` / `ModeloPlanilla` con los datos operativos que exige HU-20B (`codigoPlano`, `descripcionPieza`, `fechaEntrega` como fecha comprometida y ruta de etapas derivada de la `comparativa` ya calculada), conservando la unión discriminada por `incluirMargenes` y sin que la variante `operativa` contenga costos, importes ni márgenes (R2, R3, DD-08, RN-EXPORT-04/05/06). El guardián `esModeloCompartido` se ajusta al contrato ampliado; no se crea un segundo constructor ni una rama de negocio en el adaptador.
- Definir el MAP semántico → celdas de la hoja `1640` (`xl/worksheets/sheet1.xml`) sobre el inventario real inspeccionado: orden, cliente y descripción de la pieza en `D7`, `D10` y `D11` (neutralizando las dos fórmulas `[1]` de OP con valores de BD), fecha comprometida en `O10`, ruta de etapas y horas asignadas/ejecutadas en los bloques de mano de obra y fabricación, `MATERIALES/TERCERIZADOS` en `C48:X65` y pie en `C69:D70`. Todo dato sin fuente en el modelo queda documentado como decisión abierta, nunca inventado.
- Escribir `ID Plano: <codigoPlano>` o `ID Plano: S/P` en la celda maestra `O7` del merge `O7:R8` con `t="inlineStr"`, conservando `s="73"`, `sharedStrings.xml`, `J7:N8` y el área de impresión `'1640'!$A:$S` (DD-11, RN-EXPORT-08, spec `excel-plano-rango-confirmado`).
- Reutilizar el patcher OOXML, el gate por hash y el cargador de plantillas de C-13/C-14, ampliando el descriptor `op` solo con las celdas autorizadas de `sheet1.xml`; `exceljs` 4.4.0 exclusivamente para lectura y verificación, sin workbook generado desde cero (R6, DD-02).
- Exponer `GET /api/ops/:id/export?variante=op` sobre la ruta existente, con `Content-Disposition: OP_[NroOP]_[Cliente].xlsx`, 404 para OP inexistente, 422 para variante inválida y 500 `{ error: 'plantilla_no_encontrada', message: ... }` sin descarga parcial. La configuración de plantillas se resuelve de forma LAZY dentro del handler mediante factory, preservando la corrección de regresión de C-14.
- Fijar contractualmente la vista de impresión limpia y sin importes (área `'1640'!$A:$S` y ausencia de columnas de rentabilidad en la variante operativa); los botones, estilos de impresión y el acceso desde el detalle quedan fuera de alcance y se reservan para C-16, sujeto a la decisión abierta Q1.
- Ejecutar TDD estricto con SAFETY NET de hashes de plantilla: RED → GREEN → TRIANGULATE (mínimo dos casos) → REFACTOR, con gate por hash, compuerta manual en Excel/PDF firmada por Velco y validación OpenSpec en verde.
- Gobernanza **MEDIO**: las decisiones no obvias (límite C-15/C-16, cobertura real del inventario, campos sin fuente de datos y redondeo en la variante operativa) se documentan con alternativas y trade-offs en `design.md` y se elevan como decisiones abiertas para el orquestador, sin inventar `DD-NN`.

**Fuera de alcance:** variante de costeo ya implementada, ZIP u hoja resumen (IN-09/DD-08), auth/PIN/RBAC (R5), derivados persistidos (R3), migraciones de PostgreSQL, cambios en `CHANGES.md`, `AGENTS.md`, `CLAUDE.md`, knowledge base, documentos canónicos ni plantillas oficiales, y la superficie de UI de descarga/impresión de C-16.

**Dependencias:** C-13 (`excel-template-spike`, ADR y checklist firmada el 2026-11-26, GATE 11) y C-14 (`exportacion-costeo`, archivado el 2026-11-27). Bloquea C-16.

## Capabilities

### New Capabilities
- `exportacion-op-master`: modelo operativo sin importes, MAP entidades → celdas de `A - OP-MASTER.xlsx` (hoja `1640`), mapeo de `ID Plano` en `O7:R8`, descarga `OP_[NroOP]_[Cliente].xlsx`, endpoint `?variante=op` y contrato de impresión limpia.

### Modified Capabilities
- `modelo-planilla-compartido`: el modelo único incorpora datos operativos semánticos (plano, descripción de pieza, fecha comprometida y ruta de etapas) sin segundo constructor ni rentabilidad en la variante `operativa`.
- `exportacion-costeo-op`: la ruta existente acepta también `variante=op`; el caso que antes devolvía 422 pasa a generar un archivo operativo, conservando 404, 422 y el caso de uso `exportOp`.
- `excel-plantilla-ausente`: el contrato 500 `plantilla_no_encontrada` se consume también en el endpoint de la variante `op`, nombrando `A - OP-MASTER.xlsx` sin revelar rutas ni UNC.
- `excel-roundtrip-plantillas`: el inventario gobernado de OP se amplía a las celdas operativas de `xl/worksheets/sheet1.xml`, manteniendo el gate por hash y la conservación byte-a-byte de todas las piezas no declaradas.

## Impact

- Código: `packages/domain/src/exportacion/` (modelo y guardián compartido), `backend/src/features/exportacion/{application,excel,http}/` (caso de uso, descriptor/MAP/generador de OP, esquema Zod, handler y nombre de descarga), reutilizando patcher, gate, carga, configuración y utilidades de C-13/C-14. Sin código de aplicación en este propose.
- Plantilla: `Docs/FichasExcel/A - OP-MASTER.xlsx` como activo de solo lectura; SHA-256 verificado `4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A`; `EXCEL_TEMPLATES_DIR` obligatorio y `EXCEL_UNC_BASE` solo referencia histórica.
- API: `GET /api/ops/:id/export?variante=op`, sin auth; Swagger con respuestas 200/404/422/500; la lectura de configuración sigue siendo LAZY dentro del handler.
- Reglas y decimales: RN-EXPORT-01/02/04/05/06/08, DD-08/DD-11, IN-08/IN-09 y RN-MARGEN-05 (la variante operativa no expone importes, por lo que el redondeo comercial a escala 2 permanece en la frontera de la variante de costeo y no se aplica a la salida `op`).
- Tests: unidad del MAP y del modelo, gate por hash con mutaciones inyectadas, contrato HTTP con dobles de puertos (nunca mocks de PostgreSQL), integración con PostgreSQL 18.7 real y compuerta manual firmada; `openspec validate exportacion-op-master --strict` y `openspec validate --specs --strict` en verde.
- Dependencias ya fijadas: `exceljs` 4.4.0, Vitest 5.1.1, zod 4.6.7 y Fastify 5.12.8; sin nuevos lenguajes ni librerías en runtime.
