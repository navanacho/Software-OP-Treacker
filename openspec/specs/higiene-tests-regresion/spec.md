# higiene-tests-regresion Specification

## Purpose
Contrato de higiene para los tests de verificación y regresión: resuelven artefactos de changes archivados desde su ruta canónica, validan el formato OOXML efectivamente emitido por el patcher y escanean auth solo en código de producción, de modo que la suite conserve una señal verde confiable sin falsos positivos ni acoplamiento al ciclo de vida del change.
## Requirements
### Requirement: Tests de verificación de artefactos archivados deben resolver rutas post-archive

Los tests que verifican reportes o artefactos de un change archivado DEBEN (SHALL) apuntar a la ruta canónica bajo `openspec/changes/archive/<fecha>-<slug>/`. NO DEBEN (SHALL NOT) depender de la ruta pre-archive `openspec/changes/<slug>/` una vez que el change fue archivado.

#### Scenario: Verify-report de C-14 resuelve el archivo archivado

- **WHEN** se ejecuta `backend/test/exportacion-costeo/verify-report.test.ts` en un repo donde C-14 está archivado en `openspec/changes/archive/2026-11-27-exportacion-costeo/`
- **THEN** el test lee `verify-report.md` desde la ruta archivada y no produce fallos por contenido vacío debido a ruta inexistente

#### Scenario: El contenido del reporte archivado no se modifica

- **WHEN** se aplica la corrección de ruta
- **THEN** el archivo `openspec/changes/archive/2026-11-27-exportacion-costeo/verify-report.md` permanece byte-idéntico y las aserciones existentes del test se conservan

### Requirement: El contrato OOXML de texto en OP-MASTER debe alinearse con la emisión del patcher

Los tests de contrato del patcher OOXML para `A - OP-MASTER.xlsx` DEBEN (SHALL) validar el formato de texto efectivamente emitido por el adaptador autorizado por C-13/C-15, manteniendo las aserciones semánticas de valor, ausencia de fórmulas `<f>` y preservación de atributos relevantes. NO DEBEN (SHALL NOT) exigir un tipo de string XML distinto al emitido por el patcher vigente sin una decisión de cambio de contrato explícita.

#### Scenario: D10 y D11 se emiten como inlineStr sin fórmula

- **WHEN** `parchearPlantilla` escribe `cliente` y `descripcionPieza` en D10/D11 de la hoja `1640`
- **THEN** las celdas resultantes contienen `t="inlineStr"` con `<is><t>...</t></is>`, preservan el estilo esperado y no contienen `<f>`

#### Scenario: La triangulación con y sin plano conserva el contrato de texto

- **WHEN** se ejecutan los casos de triangulación con `codigoPlano` con valor y con `null`
- **THEN** D10/D11 mantienen el formato inlineStr esperado, O7 mantiene `ID Plano: ...`/`ID Plano: S/P` con inlineStr, y `J7:N8` y `sharedStrings.xml` permanecen intactos

#### Scenario: No se modifica la plantilla oficial

- **WHEN** se corrige el contrato de test
- **THEN** `Docs/FichasExcel/A - OP-MASTER.xlsx` no se modifica ni se genera un `.xlsx` desde cero (R6)

### Requirement: El escaneo de alcance anti-auth debe evaluar solo código de producción

El test de alcance de fundación DEBE (SHALL) verificar la ausencia de patrones de autenticación/autorización (`login`, `password`, `rbac`, `pin`) en código de producción del MVP. NO DEBE (SHALL NOT) tratar literales presentes en archivos de test (`*.test.ts`, `*.test.tsx`) como evidencia de incorporación de auth, siempre que esos archivos no sean código runtime.

#### Scenario: Literales de guarda R5 en tests no disparan falso positivo

- **WHEN** existe un archivo `*.test.ts` o `*.test.tsx` bajo `backend/src`, `frontend/src` o `packages/domain/src` que contiene literales `PIN`, `RBAC` o `login` dentro de aserciones de verificación
- **THEN** el test `no incorpora autenticación, PIN, RBAC ni archivos .xlsx nuevos` no falla por esos literales

#### Scenario: Código de producción con auth sigue siendo detectado

- **WHEN** un archivo de producción no-test bajo `backend/src`, `frontend/src` o `packages/domain/src` contiene un literal que coincide con `\b(login|password|rbac|pin)\b`
- **THEN** el test de alcance falla, preservando la guarda R5 del MVP

