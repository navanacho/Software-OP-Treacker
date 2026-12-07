## Why

El MVP ya tiene el contrato de datos del dashboard (`C-17`, `GET /api/dashboard`) y el tablero visual (`C-05`), pero no existe la vista `/dashboard` ni una base visual común: `global.css` está casi vacío y las pantallas del prototipo usan clases globales que no sobreviven al hash de CSS Modules. Sin tokens compartidos ni navegación, la HU-21 no se puede usar y el design system industrial de Velco queda sin implementar. Este es el último change del MVP.

## What Changes

- Trasladar los tokens de `Docs/design_system_velco.md` a `:root` de `frontend/src/global.css`, incluida la variante oscura (`[data-theme="dark"]` y `prefers-color-scheme: dark`), y consumirlos con `var(--token)` desde los `*.module.css`.
- Crear primitivas compartidas en `frontend/src/shared/ui/` (tarjeta KPI, badge de estado, badge de plano, tabla, botón, estado vacío/error) que compongan estados con `clsx`, sin hexadecimales en los componentes.
- Migrar las clases globales del prototipo (`.wrap`, `.card`, `.kpis`, `.st`) a CSS Modules con tokens; **NO** deben quedar como clases globales reutilizables.
- Agregar navegación principal con pestañas `/` (Tablero) y `/dashboard` (Dashboard) y estado activo. El selector de tema (HU-08) y `/configuracion` (C-10) quedan **fuera** del alcance.
- Implementar la vista `/dashboard` container/presentational con TanStack Query sobre `GET /api/dashboard`: tarjetas KPI, barras comparativas y promedios por etapa, tabla ordenable de desvíos con badge `Plano:` / `Sin plano`, filtro de período rotulado `Fecha comprometida` y filtro de estado.
- Estados vacío y de error operativo con la estética industrial (franja amarilla/negra, tipografía condensada, `tabular-nums` para cifras); React solo renderiza DTOs, sin cálculo de dominio.
- Tests de componente con Vitest + Testing Library + jsdom: orden de la tabla, etiqueta del filtro, ausencia de lógica de negocio local, uso de tokens (sin hexadecimales en componentes) y navegación activa.

### Governance

El roadmap clasifica `C-18` como **BAJO**, pero la migración de tokens reescribe `global.css` y afecta a **todas** las pantallas. Por eso el tramo de tokens se trata como **MEDIA**: checkpoint de validación (`typecheck` + suite completa del frontend en verde) antes y después de ese tramo, y sin regresiones visuales en las páginas existentes. Se declara explícitamente en lugar de mantener BAJO.

## Capabilities

### New Capabilities

- `tokens-y-primitivas-ui`: tokens de color/tipografía/espaciado en `global.css` (claro y oscuro), consumo con `var(--token)`, primitivas en `shared/ui/` compuestas con `clsx` y prohibición de hexadecimales en componentes.
- `navegacion-principal`: pestañas `/` y `/dashboard` con estado activo accesible, sin selector de tema ni `/configuracion` en el alcance.
- `dashboard-ui`: vista `/dashboard` container/presentational sobre `GET /api/dashboard` (KPI cards, barras y promedios por etapa, tabla ordenable de desvíos, filtros `Fecha comprometida` y estado, estados vacío/error) sin cálculo de dominio en React.

### Modified Capabilities

<!-- Sin cambios de requisitos: C-17 y C-05 ya están archivados y se consumen, no se modifican. -->

## Impact

- **Frontend**: `frontend/src/global.css`, nuevas primitivas en `frontend/src/shared/ui/`, nuevo feature `frontend/src/features/dashboard/{components,hooks,queries}`, cliente HTTP en `frontend/src/shared/domain-client/` (esquema Zod, tipos y `consultarDashboard`), navegación en `frontend/src/app/` y migración de `TableroPage`/`TarjetaOrden` a tokens.
- **API consumida**: `GET /api/dashboard` (contrato de C-17) con `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor`, `orden`; respuesta `{ kpis, promediosPorEtapa, filas }`.
- **Sin cambios** en `backend/`, `packages/domain/`, `Docs/`, `knowledge-base/`, `CHANGES.md` ni plantillas Excel.
- **Dependencias**: `C-17` (`dashboard-datos`) y `C-05` (`tablero-visual`), ambas implementadas y archivadas.
- **Reglas**: R1 (TDD estricto), R2 (sin cálculo de dominio en React), R3 (sin derivados persistidos), R5 (sin auth), R9 (sin `any`, TS estricto, PascalCase).
