## Why

Tras el cierre de C-17, la suite completa del backend expone 4 fallos preexistentes y ajenos al dashboard (documentados en `openspec/changes/archive/2026-12-02-dashboard-datos/apply-progress.md` §7): una ruta obsoleta en un test de verificación archivado, un contrato XML desalineado en el spike de plantillas Excel y un falso positivo de alcance que confunde literales de test con código de autenticación. Corregirlos ahora recupera una señal verde confiable sin ampliar alcance funcional ni tocar el roadmap C-18.

## What Changes

- **Falla 1 — Ruta pre-archive en verify-report de C-14**: actualizar `backend/test/exportacion-costeo/verify-report.test.ts` para que apunte al `verify-report.md` archivado en `openspec/changes/archive/2026-11-27-exportacion-costeo/`, eliminando los 10 fallos por lectura vacía. No se modifica el reporte archivado ni ninguna aserción de contenido.
- **Falla 2 — Contrato OOXML `t="str"` vs `t="inlineStr"` en OP-MASTER**: alinear el contrato de los 3 casos afectados en `backend/test/excel-template-spike/op.test.ts` (3.2 y 3.4×2) con el formato que el patcher emite hoy para celdas de texto (`inlineStr` con `<is><t>`), preservando la intención original de la prueba (sustitución de `<f>…</f><v>…</v>` y valores de D10/D11/O7). No se modifica la plantilla `Docs/FichasExcel/A - OP-MASTER.xlsx` (R6) ni se genera ningún `.xlsx` nuevo.
- **Falla 3 — Falso positivo de alcance por escaneo de tests**: ajustar `backend/test/fundacion/alcance.test.ts` para que el escaneo anti-auth/RBAC/PIN excluya archivos `*.test.ts`/`*.test.tsx` (o, equivalentemente, restrinja el análisis a código de producción), manteniendo la detección en código productivo. No se modifica `frontend/src/features/exportacion/verificacionR2R5R6.test.ts`, no se debilita la aserción y no se introduce auth real (R5).

## Capabilities

### New Capabilities

- `higiene-tests-regresion`: contrato de higiene para tests de verificación/regresión que deben permanecer estables ante archivado de changes, evolución legítima del formato OOXML y presencia de literales de dominio en archivos de test.

### Modified Capabilities

- Ninguna a nivel de spec de producto. Las specs `exportacion-op-master` y `excel-roundtrip-plantillas` ya describen el comportamiento esperado; la falla 2 es una desalineación de contrato de test con la implementación/spec vigente, no un cambio de requisito. La corrección se documenta en el diseño y se valida contra las specs existentes durante el apply.

## Impact

- **Código afectado (apply futuro, no en esta fase)**: `backend/test/exportacion-costeo/verify-report.test.ts`, `backend/test/excel-template-spike/op.test.ts`, `backend/test/fundacion/alcance.test.ts`.
- **Código inspeccionado pero no modificado**: `backend/src/features/exportacion/excel/patcher.ts`, `backend/src/features/exportacion/excel/xml.ts`, `backend/src/features/exportacion/excel/inventario.ts`; artefactos archivados de C-13, C-14, C-15 y C-17.
- **APIs/sistemas**: sin impacto. No hay cambios de endpoints, esquema, plantillas Excel, dominio, frontend ni infraestructura.
- **Riesgos/gobernanza**: la falla 2 tiene una decisión de contrato MEDIUM (ajustar test vs ajustar patcher) que se detalla en `design.md` y requiere revisión humana antes del apply. R5 permanece intacta: no se agrega auth. R6 permanece intacta: no se toca la plantilla `.xlsx`.
