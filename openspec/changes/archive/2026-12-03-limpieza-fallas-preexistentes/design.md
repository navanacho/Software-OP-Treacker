## Context

C-17 dejó 3 fallos preexistentes documentados en `openspec/changes/archive/2026-12-02-dashboard-datos/apply-progress.md` §7. No son regresiones de C-17; son desalineaciones entre tests y el estado real del repo/specs. El change es ad-hoc (fuera de CHANGES.md), depende solo de artefactos ya archivados (C-13, C-14, C-16, C-17) y no introduce comportamiento de producto.

Estado verificado:

- `backend/test/exportacion-costeo/verify-report.test.ts:6` apunta a `openspec/changes/exportacion-costeo/verify-report.md`; el archivo real está en `openspec/changes/archive/2026-11-27-exportacion-costeo/verify-report.md`. `leerReporte()` devuelve `''` si no existe, produciendo 10 fallos / 14 passing.
- `backend/test/excel-template-spike/op.test.ts` casos 3.2 y 3.4×2 esperan `t="str"><v>...</v></c>` en D10/D11. El patcher actual (`patcher.ts` + `xml.ts`) emite `t="inlineStr"><is><t>...</t></is></c>` para celdas de tipo `cadena`/`inlineStr`. Los casos 3.1, 3.5×2 y 3.6 pasan y no se tocan.
- `backend/test/fundacion/alcance.test.ts` escanea todos los `.ts/.tsx` bajo `backend/src`, `frontend/src`, `packages/domain/src`, incluyendo tests. `frontend/src/features/exportacion/verificacionR2R5R6.test.ts` (C-16, `dee1354`) contiene literales `PIN`, `RBAC`, `login` en aserciones que verifican R5, causando falso positivo.

Restricciones: R1, R2, R3, R5, R6, R8, R9, R10; sin build; sin commit/push; artefactos en español.

## Goals / Non-Goals

**Goals:**

- Restaurar señal verde de las 3 suites afectadas con el cambio mínimo y verificable.
- Mantener la intención original de cada test: verificar reporte archivado, verificar contrato OOXML de OP-MASTER, detectar auth real en código de producción.
- Hacer explícita la decisión de contrato de la falla 2 antes del apply.

**Non-Goals:**

- No cambiar comportamiento de producto, endpoints, esquemas, plantillas `.xlsx` ni dominio.
- No refactorizar patcher/xml/inventario más allá de lo estrictamente necesario si se eligiera la alternativa B (hoy no recomendada).
- No limpiar TODO/FIXME/skip/ts-ignore (alcance B, fuera).
- No tocar `CHANGES.md`, `AGENTS.md`, `CLAUDE.md`, `knowledge-base/`, `Docs/`, ni artefactos archivados existentes.
- No agregar auth/PIN/RBAC real (R5).

## Decisions

### D1 — Falla 1: ruta fija al archive conocido

**Decisión:** usar ruta fija `openspec/changes/archive/2026-11-27-exportacion-costeo/verify-report.md`.

**Rationale:** el test verifica el contenido de un reporte archivado específico de C-14; el archive tiene fecha estable y ya es la convención del repo. Es el cambio mínimo (una línea) y hace explícito qué artefacto histórico se está validando.

**Alternativas consideradas:**

- **(a) Ruta fija (elegida):** simple, explícita, cero lógica adicional. Trade-off: si alguien renombra el directorio de archive, el test vuelve a fallar con el mismo síntoma; aceptable porque los archives no se renombran.
- **(b) Resolución dinámica por glob `archive/*exportacion-costeo*/verify-report.md`:** más robusta ante renombres, pero agrega lógica de descubrimiento, ambigüedad si hubiera más de un match y oculta qué reporte exacto se valida. Rechazada por YAGNI y menor claridad.

### D2 — Falla 2: alinear el test al contrato `inlineStr` emitido por el patcher

**Decisión (MEDIUM, requiere revisión humana antes de apply):** actualizar los 3 casos del test para esperar `t="inlineStr"><is><t>...</t></is></c>` en D10/D11, manteniendo las mismas aserciones semánticas (valores, ausencia de `<f>`, estilo `s="71"`, O7 intacto en 3.4).

**Rationale:**

- La spec actual `exportacion-op-master` (main y delta C-15) exige `inlineStr` para O7 y no exige `t="str"` para D10/D11; solo define qué celdas/valores se escriben. La spec de C-13 (`excel-spike-adricion`) describe “parche quirúrgico” sin fijar el tipo de string XML.
- El patcher actual emite `inlineStr` para `tipo === 'cadena' || tipo === 'inlineStr'` (`xml.ts:36-41`) y el inventario declara D10/D11 como `tipo: 'cadena'`. Cambiar el patcher a `t="str"` sería un cambio de contrato de escritura más amplio, afectaría también D7/D10/D11/O10 y potencialmente otras celdas `cadena`, y exigiría revalidar roundtrip/gates C-13 con riesgo innecesario.
- El C-15 verify-report ya registró corrección “texto emitido como inlineStr” (línea 34-35 del verify-report archivado) como parte de la estabilización del calcChain; el comportamiento actual del patcher es coherente con esa dirección.
- R6 prohíbe tocar la plantilla; no hay evidencia de que `inlineStr` rompa la plantilla.

**Alternativas consideradas:**

- **(a) Ajustar patcher a `t="str"` (rechazada):** preservaría el literal del test, pero cambia el contrato de emisión XML. `t="str"` en SpreadsheetML es un string tipado distinto y su uso con `<v>` sin `<f>` es válido, pero el patcher hoy unifica cadena/inlineStr como inline string; revertirlo requiere definir semántica por celda, revisar inventario, y correr gates/roundtrip. Mayor superficie, mayor riesgo, sin beneficio de producto.
- **(b) Ajustar test a `inlineStr` (elegida):** cambio acotado a 3 aserciones, preserva intención (sin `<f>`, valor correcto, estilo correcto), alinea con implementación y con la dirección ya tomada en C-15. Trade-off: modifica un test de spike histórico; se compensa documentando la razón en el spec delta de higiene y manteniendo la aserción de ausencia de `<f>`.

**Nota de gobernanza:** decisión MEDIUM. El apply no debe ejecutarse sin confirmación explícita del usuario sobre esta elección.

### D3 — Falla 3: excluir archivos de test del escaneo anti-auth

**Decisión:** filtrar `fuentes` para excluir `*.test.ts` y `*.test.tsx` antes de la aserción de regex.

**Rationale:** la intención original del test es “no incorporar autenticación, PIN, RBAC…” en el código de la fundación/MVP. Los archivos de test que contienen esos literales como datos de aserción (especialmente `verificacionR2R5R6.test.ts`, cuyo propósito es verificar R5) no representan incorporación de auth. Excluir tests preserva la guarda sobre código de producción.

**Alternativas consideradas:**

- **(a) Excluir `*.test.*` (elegida):** simple, cubre el caso actual y futuros tests de verificación. Trade-off: un test mal ubicado en `src` con código auth real también quedaría excluido, pero esos archivos son tests, no runtime productivo; el riesgo residual es bajo y visible en review.
- **(b) Whitelist de `verificacionR2R5R6.test.ts`:** corrige el falso positivo puntual pero no la causa general; el próximo test de guarda R5 volverá a romper. Rechazada.
- **(c) Refinar regex para ignorar contexto de test:** frágil, complejo, propenso a falsos negativos. Rechazada.
- **(d) Mover la verificación R5 a otro lugar:** fuera de alcance y no necesario.

## Risks / Trade-offs

- **[D2 ajusta un test histórico de spike] →** Se documenta en proposal/design/spec y en el commit del apply; la aserción semántica (sin `<f>`, valor, estilo) se conserva. Si el usuario prefiere D2-a, se revierte esta decisión antes del apply.
- **[Excluir tests en D3 podría ocultar auth en helpers de test reutilizados como runtime] →** Mitigación: el filtro solo aplica a `*.test.ts(x)`; helpers de producción no usan ese sufijo. La guarda sigue cubriendo `backend/src`, `frontend/src`, `packages/domain/src`.
- **[Ruta fija en D1 se rompe si se renombra el archive] →** Mitigación: los archives son inmutables por convención; el fallo sería explícito y fácil de reparar.
- **[Cambio toca tests, no código de producción] →** Riesgo bajo de regresión funcional; el apply igualmente debe correr las suites afectadas para confirmar GREEN.

## Migration Plan

1. Confirmar con el usuario la decisión D2 (ajustar test a `inlineStr`).
2. Apply con TDD por falla: F1 RED ya existe → GREEN; F2 RED ya existe → GREEN; F3 RED ya existe → GREEN.
3. Correr suites afectadas: `backend/test/exportacion-costeo/verify-report.test.ts`, `backend/test/excel-template-spike/op.test.ts`, `backend/test/fundacion/alcance.test.ts`.
4. No build, no commit, no push, no archive salvo instrucción explícita.

Rollback: revertir los cambios de test en los 3 archivos; no hay migración de datos ni cambios de runtime.

## Open Questions

- **Requiere confirmación humana antes de apply:** ¿Se aprueba D2 (actualizar los 3 casos de test a `inlineStr`) o se prefiere D2-a (cambiar el patcher para emitir `t="str"`)? Esta es la única decisión ambigua del change.