# Apply Progress — dashboard-datos (C-17)

Registro de evidencia de la fase apply (tranches 1–3) para el change `dashboard-datos`.
Estado: **todas las tareas (1.1–8.5) completadas**. Sin build, sin cambios de UI, sin commit/push/archive.

- Fecha de cierre de apply: 2026-12-02
- `openspec validate dashboard-datos --strict` → `Change 'dashboard-datos' is valid`

---

## 1. Resumen por tranche

| Tranche | Alcance | Estado |
|---|---|---|
| 1 | Dominio puro (`decimal/dividir`, `dashboard/*`) + tests | Completado y verificado por el orquestador (25 files / 184 tests al cierre de tranche 1) |
| 2 | Backend (`features/dashboard/*`, wiring, `GET /api/dashboard`) + integración PostgreSQL real | Completado y verificado por el orquestador (4 files / 20 tests) |
| 3 | Trazabilidad RN (8.1–8.5): etiquetas RN, casos de reutilización, evidencia y verificación | Este documento |

---

## 2. Matriz de cobertura RN (tarea 8.1 / 8.2)

Regla y cantidad de casos con la etiqueta RN presente en el título `it` (RN-GLOBAL-04):

| Regla | Casos | Archivos |
|---|---|---|
| RN-DASH-01 | 10 | `ordenar-filas.test.ts`, `ruta.test.ts`, `integracion.test.ts` |
| RN-DASH-02 | 11 | `dias-calendario.test.ts`, `kpis-globales.test.ts`, `puerto-caso-uso.test.ts`, `integracion.test.ts` |
| RN-DASH-03 | 17 | `kpis-globales.test.ts`, `promedio-por-etapa.test.ts`, `fila-desvio.test.ts`, `puerto-caso-uso.test.ts` |
| RN-GLOBAL-02 | 5 | `kpis-globales.test.ts`, `promedio-por-etapa.test.ts`, `fila-desvio.test.ts` |
| RN-GLOBAL-03 | 15 | `dias-calendario.test.ts`, `kpis-globales.test.ts`, `promedio-por-etapa.test.ts`, `fila-desvio.test.ts`, `ordenar-filas.test.ts`, `puerto-caso-uso.test.ts`, `ruta.test.ts`, `integracion.test.ts` |

### RN-DASH-01 — Matriz ordenable / orden determinista
- `packages/domain/src/dashboard/ordenar-filas.test.ts` :: `ordena por numeroOp ascendente como comportamiento por defecto (RN-DASH-01)`
- `packages/domain/src/dashboard/ordenar-filas.test.ts` :: `ordena horas reales como decimal exacto y no lexicográfico (RN-DASH-01)`
- `packages/domain/src/dashboard/ordenar-filas.test.ts` :: `usa numeroOp ascendente como desempate estable en ambos sentidos (RN-DASH-01)`
- `backend/test/dashboard-datos/ruta.test.ts` :: `ordena por parámetro ordenarPor/orden (RN-DASH-01)`

### RN-DASH-02 — Filtro/ciclo por fecha comprometida (no imputación/ejecución)
- `packages/domain/src/dashboard/dias-calendario.test.ts` :: `cuenta los días entre dos fechas de planificación (RN-DASH-02)`
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `promedia los días de calendario de dos OPs (RN-DASH-02)`
- `backend/test/dashboard-datos/puerto-caso-uso.test.ts` :: `filtra por fecha_entrega inclusiva y excluye fuera de rango (RN-DASH-02)`
- `backend/test/dashboard-datos/integracion.test.ts` :: `7.1 incluye bordes de fecha_entrega y excluye fuera de rango (RN-DASH-02)`

### RN-DASH-03 — Derivados, no duplicados
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `suma horas canónicas y calcula eficiencia sobre varias OPs (RN-DASH-03, RN-GLOBAL-02)`
- `packages/domain/src/dashboard/promedio-por-etapa.test.ts` :: `agrupa la misma etapa de dos OPs y promedia por OP (RN-DASH-03, RN-GLOBAL-02)`
- `packages/domain/src/dashboard/fila-desvio.test.ts` :: `arma la fila con ahorro de horas y margen neto de la tasa inyectada (RN-DASH-03, RN-GLOBAL-02)`
- `backend/test/dashboard-datos/puerto-caso-uso.test.ts` :: `DashboardRepository expone solo listarParaDashboard (solo lectura) (RN-DASH-03)`

### RN-GLOBAL-02 — Derivados canónicos (sin reimplementar fórmulas)
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `compone totales y eficiencia con las reglas canónicas de horas (RN-GLOBAL-02, RN-DASH-03)`
- `packages/domain/src/dashboard/fila-desvio.test.ts` :: `usa calcularDesvioHoras y margenReal canónicos sin reimplementar fórmulas (RN-GLOBAL-02, RN-DASH-03)`
- `packages/domain/src/dashboard/promedio-por-etapa.test.ts` :: `agrupa la misma etapa de dos OPs y promedia por OP (RN-DASH-03, RN-GLOBAL-02)`

### RN-GLOBAL-03 — Datos faltantes sin excepción (vacío, /0, fechas inválidas, OP sin etapas, null)
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `devuelve KPIs en cero y ciclo null para una cartera vacía (RN-DASH-03, RN-GLOBAL-03)`
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `devuelve eficiencia null cuando las horas vendidas son cero (RN-DASH-03, RN-GLOBAL-03)`
- `packages/domain/src/dashboard/promedio-por-etapa.test.ts` :: `una OP sin etapas ni partes no genera una fila artificial (RN-GLOBAL-03)`
- `packages/domain/src/dashboard/fila-desvio.test.ts` :: `construye la fila de una OP sin etapas con avance cero y semáforo resuelto (RN-GLOBAL-03)`
- `backend/test/dashboard-datos/integracion.test.ts` :: `7.3 cubre cartera vacía, OP sin etapas y OP con codigo_plano/cliente null (RN-GLOBAL-03)`

---

## 3. Casos agregados / reetiquetados (tarea 8.1 / 8.2)

Solo se tocaron tests de dashboard (dominio y backend). No se agregó ni modificó lógica de producción.

### Casos nuevos (8.2 GREEN, sin lógica nueva)
- `packages/domain/src/dashboard/kpis-globales.test.ts` :: `compone totales y eficiencia con las reglas canónicas de horas (RN-GLOBAL-02, RN-DASH-03)` — compara la salida de `calcularKpisGlobales` contra `calcularHorasVendidasTotales` + `calcularHorasRealesTotales` + `calcularConsumoHoras` invocadas directamente.
- `packages/domain/src/dashboard/fila-desvio.test.ts` :: `usa calcularDesvioHoras y margenReal canónicos sin reimplementar fórmulas (RN-GLOBAL-02, RN-DASH-03)` — compara `filaDesvioOp` contra `calcularDesvioHoras` y `margenReal`(+`costoMaterialReal`) canónicos.

### Reetiquetados (etiqueta RN agregada al título `it`; pruebas y aserciones sin cambios)
- `packages/domain/src/dashboard/dias-calendario.test.ts` — 5 títulos con `(RN-DASH-02)` / `(RN-GLOBAL-03)`.
- `packages/domain/src/dashboard/kpis-globales.test.ts` — 10 títulos con `(RN-DASH-02/03, RN-GLOBAL-02/03)`.
- `packages/domain/src/dashboard/promedio-por-etapa.test.ts` — 6 títulos con `(RN-DASH-03, RN-GLOBAL-02/03)`.
- `packages/domain/src/dashboard/fila-desvio.test.ts` — 6 títulos con `(RN-DASH-03, RN-GLOBAL-02/03)`.
- `packages/domain/src/dashboard/ordenar-filas.test.ts` — todos los títulos con `(RN-DASH-01)` (+ `RN-GLOBAL-03` en el caso de colección vacía).
- `backend/test/dashboard-datos/puerto-caso-uso.test.ts` — `(RN-GLOBAL-03)` y `(RN-DASH-03)`.
- `backend/test/dashboard-datos/ruta.test.ts` — `(RN-DASH-01)` y `(RN-GLOBAL-03)`.
- `backend/test/dashboard-datos/integracion.test.ts` — `(RN-DASH-01, RN-SEMAFORO)` y `(RN-GLOBAL-03)`.

---

## 4. TDD evidence table

| Task | Test file | Layer | Safety net | RED | GREEN | TRIANGULATE | REFACTOR |
|---|---|---|---|---|---|---|---|
| 8.1 | `packages/domain/src/dashboard/*.test.ts` | Dominio puro | Baseline 25 files / 184 tests | Etiqueta RN ausente en títulos `it` (solo en `describe`) → relabel | Títulos con RN; 46/46 en `src/dashboard` | ≥2 casos por regla (ver matriz) | Dominio 25/186 verde; typecheck limpio |
| 8.2 | `kpis-globales.test.ts`, `fila-desvio.test.ts` | Dominio puro | 25 files / 184 tests | Caso ausente (hueco de trazabilidad de reutilización) | Ambos casos pasan con producción existente (46/46) | Suma%/desvío/margen contrastados contra canónicos | 25/186 verde; sin cambios de producción |
| 8.3 | `dashboard/*.ts` (grep/read) | Dominio + backend | — | — | — | Ver §5 | — |
| 8.4 | suites completas | Dominio + backend + 3 workspaces | — | — | Dominio 186, dashboard backend 20/20 | backend por lotes (ver §6) | typecheck 3 workspaces limpio |
| 8.5 | — | Tooling | — | — | `openspec validate --strict` OK | — | — |

> Semántica RED en esta tranche: el change ya tiene la producción implementada (tranches 1–2). Para las tareas de trazabilidad, RED = regla sin etiqueta / caso de reutilización ausente (hueco de trazabilidad, RN-GLOBAL-04); GREEN = el caso pasa con la producción canónica ya existente, sin agregar lógica.

---

## 5. TRIANGULATE — reutilización de reglas canónicas (tarea 8.3)

Evidencia (grep/read) de que el dashboard consume funciones canónicas y no reimplementa sumas/porcentajes/semáforo:

**Dominio (`packages/domain/src/dashboard/*.ts`)**
- `kpis-globales.ts` → `calcularHorasVendidasTotales`, `calcularHorasRealesTotales`, `calcularConsumoHoras` (RN-HORAS).
- `promedio-por-etapa.ts` → `comparativaPorEtapa`, `calcularHorasVendidasTotales`, `calcularHorasRealesTotales`, `dividir` (RN-HORAS).
- `fila-desvio.ts` → `construirTarjetaOrden` (que aplica `calcularAvance` + `calcularSemaforo`, RN-AVANCE/RN-SEMAFORO), `calcularDesvioHoras` (RN-HORAS), `margenReal` + `costoMaterialReal` (RN-MARGEN), y `restar('100.00', porcentajeConsumo)` para el signo de ahorro.
- `ordenar-filas.ts` → `comparar` (decimal exacto).

**Backend (`backend/src/features/dashboard/**`)**
- `application/getDashboard.ts` importa desde `@velco/domain`: `calcularKpisGlobales`, `comparativaPorEtapa`, `construirTarjetaOrden`, `filaDesvioOp`, `ordenarFilasDesvio`, `promedioPorEtapa`; solo orquesta y filtra.
- Único `reduce` en dominio dashboard: suma de días de calendario en `kpis-globales.ts` (métrica de ciclo, no fórmula de horas/margen).
- `PrismaDashboardRepository.ts` usa `.toFixed()` solo para serializar `Prisma.Decimal` a string exacto del contrato (transporte), no para derivar.
- Sin definiciones duplicadas de `calcularSemaforo|calcularAvance|calcularHoras|margenReal|calcularConsumoHoras|calcularDesvioHoras` en `dashboard/` ni `features/dashboard/` (grep vacío).

---

## 6. Verification evidence (tarea 8.4)

### Dominio
- `npm test -w @velco/domain` → **25 files / 186 tests passed** (baseline 184; +2 casos de reutilización).
- Subconjunto dashboard: `npx vitest run src/dashboard` (cwd `packages/domain`) → **5 files / 46 tests passed**.

### Backend (por lotes, cwd `backend/`, excluye `exportacion-costeo` por falla pre-existente)
- `test/configuracion-global` + `test/core-order-models` → 8 files / 37 passed.
- `test/dashboard-datos` → **4 files / 20 passed** (incluye 4/4 integración PostgreSQL real `postgres:18.7`).
- `test/excel-template-spike` → 16 files / 88 tests: **85 passed, 3 failed** (pre-existente, ver §7).
- `test/fundacion` + `test/tablero-read-api` → 21 files / 104 tests: **103 passed, 1 failed** (pre-existente, ver §7).
- `test/horas-reales-api` + `test/exportacion-op-master` → 17 files / 94 passed.
- `test/ordenes-y-linea-base-api` → 21 files / 36 passed.

Total backend ejecutado (sin `exportacion-costeo`): **87 files / 379 tests → 375 passed, 4 failed (fallas pre-existentes y ajenas a C-17)**.

### Typecheck (tres workspaces, sin build)
- `npm run typecheck --workspaces --if-present` → `@velco/domain`, `@velco/backend`, `@velco/frontend` **sin errores**.

### Validación
- `openspec validate dashboard-datos --strict` → `Change 'dashboard-datos' is valid`.

---

## 7. Fallas pre-existentes (NO corregidas — fuera de alcance)

1. **`exportacion-costeo` (conocida):** `backend/test/exportacion-costeo/verify-report.test.ts` — 10 failing / 14 passing. Causa: lee `openspec/changes/exportacion-costeo/verify-report.md`, pero el change se archivó en `openspec/changes/archive/2026-11-27-exportacion-costeo/`, por lo que la lectura devuelve `''`. No modificado.

2. **`excel-template-spike` (descubierta al correr el backend completo):** `backend/test/excel-template-spike/op.test.ts` — 3 failing / 85 passing en ese lote (tests 3.2, 3.4×2). Causa: el patcher OOXML de `A - OP-MASTER` emite `t="inlineStr"` donde el test espera `t="str"` en D10/D11. Archivo no modificado por esta tranche; ajeno al dashboard.

3. **`fundacion` (descubierta al correr el backend completo):** `backend/test/fundacion/alcance.test.ts` → `no incorpora autenticación, PIN, RBAC...` falla porque escanea todo el source y hace match de `\b(pin|rbac)\b` (case-insensitive) contra `frontend/src/features/exportacion/verificacionR2R5R6.test.ts` (líneas 38/41, último commit `dee1354` de C-16). Falso positivo de alcance; archivo no modificado.

> Nota: 2 y 3 no fueron reportadas por el orquestador porque sólo se ejecutó `test/dashboard-datos`. Ninguna se relaciona con `dashboard-datos` ni con archivos tocados en esta tranche (solo tests de dashboard, `tasks.md` y este archivo).

---

## 8. Alcance — archivos tocados

Permitidos y efectivamente modificados:
- `packages/domain/src/dashboard/dias-calendario.test.ts`
- `packages/domain/src/dashboard/kpis-globales.test.ts`
- `packages/domain/src/dashboard/promedio-por-etapa.test.ts`
- `packages/domain/src/dashboard/fila-desvio.test.ts`
- `packages/domain/src/dashboard/ordenar-filas.test.ts`
- `backend/test/dashboard-datos/puerto-caso-uso.test.ts`
- `backend/test/dashboard-datos/ruta.test.ts`
- `backend/test/dashboard-datos/integracion.test.ts`
- `openspec/changes/dashboard-datos/tasks.md` (checkboxes 8.1–8.5)
- `openspec/changes/dashboard-datos/apply-progress.md` (este archivo)

No se tocó: código de producción, `frontend/` de aplicación, `exportacion-costeo`, `excel-template-spike`, `fundacion`, `CHANGES.md`, `AGENTS.md`, `CLAUDE.md`, ni artefactos archivados. Sin commit, push, archive ni build.
