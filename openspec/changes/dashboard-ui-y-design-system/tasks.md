## 1. Checkpoint y tokens del design system (tramo MEDIA)

- [x] 1.1 Ejecutar `npm run typecheck` y `npm run test` del frontend y registrar la lÃ­nea base en verde antes de tocar tokens.
- [x] 1.2 RED: test que verifica que `:root` de `frontend/src/global.css` declara los tokens claros (`--bg`, `--surface`, `--head`, `--ink`, `--mute`, `--line`, `--track`, `--yel`, `--accent`, `--ok`, `--warn`, `--bad`, `--done`).
- [x] 1.3 GREEN: agregar los tokens claros y las familias tipogrÃ¡ficas/espaciado en `:root` de `global.css` segÃºn `Docs/design_system_velco.md` Â§2â€“Â§4.
- [x] 1.4 RED: test que verifica la variante oscura en `[data-theme="dark"]` y en `@media (prefers-color-scheme: dark)`.
- [x] 1.5 GREEN: agregar la variante oscura de tokens en `global.css`.
- [x] 1.6 RED: test guardiÃ¡n que prohÃ­be literales hexadecimales en `frontend/src/**/*.tsx` y en los `*.module.css` de `shared/ui/` y `features/dashboard/`, y que verifica que `global.css` no define `.wrap`, `.card`, `.kpis` ni `.st` como clases globales.
- [x] 1.7 GREEN: tokenizar `TableroPage.module.css` (franja) y `TarjetaOrden.module.css` (semÃ¡foro y barra) con `var(--token)`; dejar los mÃ³dulos nuevos usando solo `var()`.
- [x] 1.8 TRIANGULATE (â‰¥2 casos): tokens con (a) claro presente, (b) oscuro por atributo, (c) oscuro por media; y (d) ausencia de clases globales del prototipo.
- [x] 1.9 REFACTOR: extraer helper de lectura de CSS en los tests de tokens si reduce duplicaciÃ³n; suite en verde.
- [x] 1.10 Checkpoint posterior al tramo: `npm run typecheck` + `npm run test` en verde y revisiÃ³n de las pÃ¡ginas existentes sin regresiones visuales.

## 2. Primitivas compartidas y navegaciÃ³n principal

- [ ] 2.1 RED: test de `Boton` con variantes primario/ghost componiendo clases con `clsx`.
- [ ] 2.2 GREEN: implementar `Boton` en `frontend/src/shared/ui/` con su `*.module.css` basado en tokens.
- [ ] 2.3 RED: test de `BadgeEstado` (ok/warn/bad/done) y `BadgePlano` (`Plano: <codigo>` / `Sin plano`).
- [ ] 2.4 GREEN: implementar `BadgeEstado` y `BadgePlano` en `shared/ui/` con tokens y `clsx`.
- [ ] 2.5 RED: test de `TarjetaKpi` (cifra, tÃ­tulo, subtÃ­tulo) y `BarraComparativa` (proporciÃ³n vendidas/reales).
- [ ] 2.6 GREEN: implementar `TarjetaKpi` y `BarraComparativa` en `shared/ui/`.
- [ ] 2.7 RED: test de `Tabla` (semÃ¡ntica `table`/`thead`/`tbody`, cifras `tabular-nums`) y `EstadoMensaje` (vacÃ­o y error con `role="alert"`).
- [ ] 2.8 GREEN: implementar `Tabla` y `EstadoMensaje` en `shared/ui/`.
- [ ] 2.9 TRIANGULATE (â‰¥2 casos): primitivas con (a) estado `ok` y `bad`, (b) plano y sin plano, (c) cifra nula mostrada como `â€”`.
- [ ] 2.10 RED: test de `NavegacionPrincipal` con enlaces `/` y `/dashboard`, estado activo (`aria-current="page"`) y ausencia de selector de tema y de pestaÃ±a `/configuracion`.
- [ ] 2.11 GREEN: implementar `NavegacionPrincipal` con `NavLink` + `clsx` en `frontend/src/app/` y montarla sobre `<Routes>` en `App`.
- [ ] 2.12 TRIANGULATE (â‰¥2 casos): (a) Tablero activo en `/` y Dashboard inactivo, (b) Dashboard activo en `/dashboard` y Tablero inactivo.
- [ ] 2.13 REFACTOR: unificar clases activas y estilos de tab; suite en verde.

## 3. Vista `/dashboard`: cliente, hook, componente y filtros

- [ ] 3.1 RED: test de `consultarDashboard` que arma el query string omitiendo vacÃ­os, valida la respuesta con Zod y trata una respuesta invÃ¡lida como error.
- [ ] 3.2 GREEN: implementar `consultarDashboard`, `EsquemaRespuestaDashboard`, `FiltrosDashboard` y tipos en `frontend/src/shared/domain-client/consultarDashboard.ts`.
- [ ] 3.3 RED: test de `useDashboard` que reenvÃ­a `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor` y `orden` como query.
- [ ] 3.4 GREEN: implementar `useDashboard` (TanStack Query) y `clavesDashboard` en `frontend/src/features/dashboard/`.
- [ ] 3.5 TRIANGULATE (â‰¥2 casos): cliente/hook con (a) `estado=Atrasado`, (b) `ordenarPor=horasReales&orden=desc`.
- [ ] 3.6 RED: test de `DashboardPage` contenedor que cubre loading, error (`role="alert"` + reintento) y vacÃ­o (sin filtros vs con filtros).
- [ ] 3.7 GREEN: implementar `DashboardPage` container/presentational y registrar la ruta `/dashboard` en `App`.
- [ ] 3.8 RED: test de `KpisDashboard` que muestra horas vendidas/reales, eficiencia, ciclo y conteo por estado, con `â€”` en valores `null`.
- [ ] 3.9 GREEN: implementar `KpisDashboard` con `TarjetaKpi`.
- [ ] 3.10 RED: test de `BarrasPorEtapa` que dibuja barras comparativas y promedios por etapa, con `â€”` en promedios `null`.
- [ ] 3.11 GREEN: implementar `BarrasPorEtapa` con `BarraComparativa`.
- [ ] 3.12 RED: test de `TablaDesvios` con las nueve columnas, badge `Plano:`/`Sin plano`, cifras alineadas y desvÃ­o negativo resaltado.
- [ ] 3.13 GREEN: implementar `TablaDesvios` con `Tabla`, `BadgePlano` y `BadgeEstado`.
- [ ] 3.14 RED: test de ordenamiento por cabecera que envÃ­a `ordenarPor`/`orden` (alternando asc/desc) y refleja `aria-sort`.
- [ ] 3.15 GREEN: implementar cabeceras ordenables (botÃ³n en `th`) delegando en la API.
- [ ] 3.16 RED: test de `FiltrosDashboard` con perÃ­odo rotulado `Fecha comprometida` (envÃ­a `fechaDesde`/`fechaHasta`) y estado con `Todas` + cuatro `EstadoSemaforo` agrupados en `optgroup` Activas/Terminadas.
- [ ] 3.17 GREEN: implementar `FiltrosDashboard` con guardia `fechaDesde <= fechaHasta` y aviso inline.
- [ ] 3.18 RED: test de rÃ³tulo/formato del desvÃ­o porcentual (positivo = ahorro, negativo = pÃ©rdida, `null` = `â€”`, sin invertir signo).
- [ ] 3.19 GREEN: implementar el rÃ³tulo `DesvÃ­o %` con leyenda `positivo = ahorro` y colores por token.
- [ ] 3.20 RED: test guardiÃ¡n que verifica que `features/dashboard` no importa `calcular*`, `filaDesvioOp`, `promedioPorEtapa` ni `ordenarFilasDesvio`, y que no usa `any`.
- [ ] 3.21 GREEN: ajustar imports y estilos para satisfacer el guardiÃ¡n (solo type-only de `@velco/domain`).
- [ ] 3.22 TRIANGULATE (â‰¥2 casos): (a) ordenar por `horasReales` asc y desc, (b) KPIs con eficiencia `null`, (c) filtro `Todas` no envÃ­a `estado`.
- [ ] 3.23 REFACTOR: extraer formateadores puramente presentacionales (sin recÃ¡lculo) y limpiar duplicaciÃ³n; suite en verde.

## 4. Accesibilidad, contrato visual y verificaciÃ³n final

- [ ] 4.1 RED: test de accesibilidad de la tabla (`th` con `scope`, `aria-sort`, botÃ³n de orden focusable) y de la franja decorativa (`aria-hidden`).
- [ ] 4.2 GREEN: ajustar la tabla y la franja de precauciÃ³n segÃºn el test de accesibilidad.
- [ ] 4.3 RED: test de contrato visual que verifica `tabular-nums` en cifras, franja amarilla/negra presente en estados vacÃ­o/error y uso de tokens (sin hex en componentes).
- [ ] 4.4 GREEN: aplicar los ajustes visuales pendientes con tokens y estÃ©tica industrial.
- [ ] 4.5 TRIANGULATE (â‰¥2 casos): (a) `aria-sort` alterna asc/desc, (b) franja `aria-hidden` en vacÃ­o y error.
- [ ] 4.6 REFACTOR: consolidar tests duplicados de tokens/estilo; suite en verde.
- [ ] 4.7 Ejecutar `openspec validate dashboard-ui-y-design-system --strict` y corregir hasta que pase.
- [ ] 4.8 Ejecutar `npm run typecheck` y `npm run test` del frontend y confirmar ambos en verde.
