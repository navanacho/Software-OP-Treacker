## Context

`C-17` (`dashboard-datos`) ya expone `GET /api/dashboard` con `{ kpis, promediosPorEtapa, filas }`, filas con `numeroOp`, `codigoPlano`, `cliente`, `estado`, `horasVendidas`, `horasReales`, `desvioHoras`, `desvioPorcentaje`, `margenNeto`, y query params `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor`, `orden`. `C-05` dejó el tablero visual. Hoy el frontend no tiene vista `/dashboard`, ni cliente/hook para ese endpoint, ni tokens en `global.css`: cada `*.module.css` repite colores propios (por ejemplo `TableroPage.module.css` usa `#f5c400/#111` en la franja y `TarjetaOrden.module.css` usa hex de semáforo). El `global.css` solo tiene un reset mínimo.

Este change es el último del MVP (HU-21). Consume el contrato de C-17 sin modificarlo: React solo renderiza derivados (RN-GLOBAL-02, RN-DASH-03, R2, R3). La estética objetivo está en `Docs/design_system_velco.md` §1–§7 y el mapeo de implementación en DD-13.

**Governance:** el roadmap marca `C-18` como BAJO, pero el tramo de tokens reescribe `global.css` y toca estilos de todas las pantallas. Este design eleva ese tramo a **MEDIA**: checkpoint de validación (`npm run typecheck` + suite completa del frontend en verde) antes de tocar tokens y después del tramo, sin regresiones visuales en las páginas existentes.

## Goals / Non-Goals

**Goals:**

- Centralizar en `:root` y en la variante oscura los tokens de `Docs/design_system_velco.md` y consumirlos con `var(--token)`.
- Crear primitivas presentacionales reutilizables en `frontend/src/shared/ui/` compuestas con `clsx`.
- Agregar navegación principal Tablero/Dashboard con estado activo accesible.
- Implementar `/dashboard` container/presentational con TanStack Query sobre `GET /api/dashboard`: KPI cards, barras y promedios por etapa, tabla ordenable de desvíos, filtros `Fecha comprometida` y estado, estados vacío/error.
- Cubrir todo con TDD estricto (RED → GREEN → TRIANGULATE ≥2 casos → REFACTOR) con Vitest + Testing Library + jsdom.

**Non-Goals:**

- Selector de tema (HU-08) y reescritura de `/configuracion` (C-10): fuera de alcance.
- Cambios en `backend/`, `packages/domain/`, contrato de la API, persistencia o migraciones.
- Cálculo de dominio en React, reordenamiento client-side con recálculo, auth/PIN/RBAC, analítica histórica (HU-17).
- Restyling integral de pantallas heredadas: solo se tokeniza lo necesario para el board y lo nuevo (ver Decisión 6).

## Decisions

1. **Tokens en `global.css`: hex solo en la fuente.** Se declaran en `:root` los tokens de color (`--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--yel`, `--accent`, `--ok`, `--warn`, `--bad`, `--done`), las familias tipográficas (`--font-display`, `--font-body`) y helpers de layout. La variante oscura se define en `[data-theme="dark"]` y en `@media (prefers-color-scheme: dark)`. Los `*.module.css` nuevos consumen `var(--token)`; ningún `*.tsx` contiene hex. *Alternativa descartada:* tokenizar en JS o usar `:global()`; rompe CSS Modules y R9. *Alternativa descartada:* repetir hex en cada módulo; duplica la fuente de verdad (DD-13).

2. **Primitivas en `frontend/src/shared/ui/`.** Se crean componentes presentacionales en PascalCase y TS estricto: `Boton` (primario/ghost), `BadgeEstado` (variantes del semáforo), `BadgePlano` (`Plano: <codigo>` / `Sin plano`), `TarjetaKpi`, `BarraComparativa`, `Tabla` (shell con `thead`/`tbody`, cifras `tabular-nums`) y `EstadoMensaje` (vacío/error). Cada una con su `*.module.css` y variantes compuestas con `clsx`. La tabla de desvíos concreta vive en `features/dashboard/components/TablaDesvios.tsx` y reutiliza `Tabla` y `BadgePlano`. El `BadgePlano` existente en `features/ordenes` se conserva sin cambios para no arriesgar regresiones; el dashboard usa el de `shared/ui/`. *Alternativa descartada:* primitivas en cada feature; duplica estilos y rompe el design system.

3. **Navegación con `NavLink` y estado activo nativo.** `NavegacionPrincipal` en `frontend/src/app/` usa `NavLink` de React Router 7, que aplica `aria-current="page"` y expone `isActive`; la clase activa se compone con `clsx(estilos.tab, isActive && estilos.activa)`. Solo dos destinos (`/`, `/dashboard`); sin selector de tema ni pestaña `/configuracion`. Se monta por encima de `<Routes>` dentro del `MemoryRouter` que ya usa `App`. *Alternativa descartada:* `useLocation` manual; reimplementa lo que `NavLink` ya da y arriesga el `aria-current`.

4. **Cliente y hook aislados en `shared/domain-client` + `features/dashboard/hooks`.** Nuevo `frontend/src/shared/domain-client/consultarDashboard.ts` con `FiltrosDashboard`, `ClaveOrdenDashboard`, `EsquemaRespuestaDashboard` (Zod) y `consultarDashboard(filtros, consulta = fetch)` que arma el query string omitiendo vacíos y valida la respuesta. Se reutiliza `ESTADOS` de `esquemas.ts` y el tipo `EstadoSemaforo` de `@velco/domain` (import type-only). `useDashboard(filtros)` usa TanStack Query con `clavesDashboard(filtros)` en la key. Se mantiene el diff de C-18 aislado y no se tocan los esquemas existentes. *Alternativa descartada:* extender `esquemas.ts`/`tipos.ts`; amplía el blast radius sin necesidad.

5. **Container/presentational estricto.** `DashboardPage` (contenedor) guarda `filtros`, invoca `useDashboard`, y decide loading/error/empty. `KpisDashboard`, `BarrasPorEtapa`, `TablaDesvios`, `FiltrosDashboard` y los estados son presentacionales puros por props. Los componentes no importan funciones de cálculo del dominio ni reimplementan sumas/porcentajes/semáforos. La única importación de `@velco/domain` permitida es type-only (`EstadoSemaforo`). Un test guardián verifica que `features/dashboard` no importe `calcular*`, `filaDesvioOp`, `promedioPorEtapa` ni `ordenarFilasDesvio`. *Alternativa descartada:* calcular en el contenedor; duplica reglas (R2/R3, RN-GLOBAL-02).

6. **Migración de tokens acotada y con checkpoint.** El tramo MEDIA: (a) se agregan tokens a `global.css`; (b) se reemplazan los hex de la **paleta industrial** en el board por tokens (`TableroPage.module.css` `.franja` → `--yel`/`--ink`-equivalente; `TarjetaOrden.module.css` bordes de semáforo → `--ok`/`--warn`/`--bad`/`--done`; barra → `--track`); (c) los módulos nuevos (`dashboard`, `shared/ui`) usan solo `var()`. Los hex incidentales de pantallas heredadas no pertenecientes a la paleta (exportación, salud, detalle) **no** se reescriben para evitar restyling no solicitado; se listan como deuda visual y el test guardián solo prohíbe hex en `*.tsx` y en los módulos nuevos. Checkpoint obligatorio: suite frontend + typecheck en verde **antes** de tocar tokens y **después** del tramo, y sin regresiones en las páginas existentes. *Alternativa descartada:* tokenizar todo el frontend en C-18; riesgo de regresión visual alto y fuera de alcance.

7. **Ordenamiento resuelto por la API (OQ-4).** La tabla delega en `ordenarPor`/`orden`; la cabecera ordenable es un `<button>` dentro del `<th>` con `aria-sort`, alternando `asc`/`desc`. No se reordena en cliente ni se recalculan valores derivados; como máximo, un reorden local sería optimización de UI, pero en C-18 no se implementa. Default `numeroOp asc` (contrato C-17). *Alternativa descartada:* ordenar en React; duplica comparación decimal y desalinea la API.

8. **Filtros `Fecha comprometida` y estado con agrupación presentacional (OQ-1).** El período se rotula `Fecha comprometida` (fieldset/legend) con dos `date` inputs que envían `fechaDesde`/`fechaHasta`; si `fechaDesde > fechaHasta` se muestra un aviso inline y no se consulta (evita 422 ruidoso). El estado usa un `<select>` con `Todas` + los cuatro `EstadoSemaforo`; la agrupación de HU-21 se expresa con `optgroup`: `Activas` = `Atrasado`, `En riesgo`, `En plazo`, y `Terminadas` = `Terminado`. No se ofrece un filtro OR `Activas` porque la API filtra por un único `estado`; la agrupación es solo rótulo. *Alternativa descartada:* inventar un enum `Todas/Activas/Terminadas`; obligaría a OR server-side y a tocar C-17.

9. **Rótulo del desvío porcentual (OQ-2).** La columna se rotula `Desvío %` con leyenda `positivo = ahorro` (coherente con `desvioPorcentaje = 100 - %consumo`). El valor se muestra tal como llega (sin cambiar el signo): positivo con `--ok`, negativo con `--bad`, `null` como `—`. No se reformatea ni se recalcula. *Alternativa descartada:* mostrar consumo (`%consumo`) invirtiendo la semántica; confunde ahorro con pérdida y diverge del contrato.

10. **Estados vacío/error con estética industrial y accesibles.** Reutilizan `EstadoMensaje` de `shared/ui` con franja amarilla/negra decorativa (`aria-hidden`), tipografía condensada y tokens; el error usa `role="alert"` y acción de reintento (`refetch`). El vacío distingue "sin datos" de "sin resultados por filtros" y ofrece limpiar filtros. *Alternativa descartada:* mensajes en texto plano sin tokens; rompe la identidad visual y accesibilidad.

## Risks / Trade-offs

- **[Regresión visual por tokenización] →** Governance MEDIA: checkpoint de suite + typecheck antes/después del tramo y revisión de las páginas existentes; se tokeniza solo la paleta industrial del board y lo nuevo.
- **[Confusión del signo del desvío] →** rótulo explícito `positivo = ahorro` y colores por token; decisión confirmada por el humano (OQ-2, 2026-12-07).
- **[Taxonomía de estado distinta a HU-21] →** `EstadoSemaforo` (cuatro valores) con `optgroup` Activas/Terminadas; decisión confirmada por el humano (OQ-1, 2026-12-07). Si se requiere un filtro OR, es un change de API posterior.
- **[Duplicación de `BadgePlano`] →** el feature de órdenes conserva su badge; el dashboard usa el de `shared/ui`. Consolidar es deuda menor posterior, no se hace en C-18 para no romper tests existentes.
- **[Cartera completa en cada consulta] →** el endpoint de C-17 ya lee toda la cartera; aceptable para el volumen del MVP y sin cambios de contrato.
- **[Mensajes por datos incompletos] →** `null` en eficiencia/promedio/desvío % se muestra como `—` sin excepción (RN-GLOBAL-03).

## Migration Plan

1. Baseline: `npm run test` y `npm run typecheck` del frontend en verde (checkpoint previo al tramo de tokens).
2. Tokens en `:root` + variante oscura; tokenizar board y módulos nuevos; revisar páginas existentes (checkpoint posterior, suite + typecheck en verde).
3. Primitivas en `shared/ui/` y navegación con estado activo.
4. `/dashboard` con cliente, hook, componentes y estados.
5. Verificación final: `openspec validate dashboard-ui-y-design-system --strict` + suite/typecheck del frontend.

Rollback: revertir los commits del change; no hay cambios de esquema ni de datos. Sin migraciones.

## Open Questions (resueltas 2026-12-07)

- **OQ-1 (RESUELTA — confirmada por el humano):** el filtro de estado usa los cuatro valores de `EstadoSemaforo` (alineado con `GET /api/dashboard`) y la agrupación de HU-21 se expresa solo como rótulo (`Terminado` = Terminadas; `Atrasado`/`En riesgo`/`En plazo` = Activas) con `optgroup`, sin filtro OR. Un filtro real «Activas» requeriría OR en la API (change posterior).
- **OQ-2 (RESUELTA — confirmada por el humano):** la etiqueta visible del desvío porcentual muestra el signo de ahorro (`100 - %consumo`, positivo = ahorro) con leyenda `positivo = ahorro`; no se invierte el signo.
- **OQ-4 (RESUELTA — confirmada por el humano):** el ordenamiento interactivo se resuelve en la API (`ordenarPor`/`orden`); C-18 no reordena ni recalcula en cliente.
- **OQ-5 (ACEPTADA — deuda registrada):** los hex incidentales de pantallas heredadas (exportación, salud, detalle) quedan fuera del tramo de tokens de C-18; se sugiere un change de higiene visual posterior.
