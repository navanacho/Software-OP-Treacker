## 1. Base decimal y de fechas del dashboard (TDD)

- [ ] 1.1 RED: escribir tests puros en `packages/domain/src/decimal/` para una nueva operación `dividir` exacta con escala 2, incluido divisor `0` que devuelve `null`, sin `number` (R9)
- [ ] 1.2 GREEN: implementar `dividir` sobre `bigint` en `packages/domain/src/decimal/operaciones.ts` y reexportarla desde `packages/domain/src/index.ts`, sin redondeo comercial
- [ ] 1.3 RED: escribir tests puros en `packages/domain/src/dashboard/` para el helper de días de calendario entre dos fechas `YYYY-MM-DD`, con bordes de mes/año y fechas inválidas que aportan `0` sin excepción (RN-GLOBAL-03)
- [ ] 1.4 GREEN: implementar el helper de días de calendario sobre medianoches UTC, sin depender de la zona horaria del proceso
- [ ] 1.5 TRIANGULATE: cubrir divisor cero, negativos, ceros a la derecha y diferencias de año bisiesto (mínimo dos casos por regla, RN-GLOBAL-04)
- [ ] 1.6 REFACTOR: verificar `npm run typecheck -w @velco/domain` sin `any` y que el módulo no importa Fastify, Prisma, React ni `exceljs` (R2, R9)

## 2. KPIs globales (TDD)

- [ ] 2.1 RED: escribir tests puros en `packages/domain/src/dashboard/` para `calcularKpisGlobales`, `conteoPorEstado` y `tiempoPromedioCiclo` (RN-DASH-01, RN-DASH-02, RN-DASH-03): totales, eficiencia, conteo por estado, ciclo promedio y cartera vacía
- [ ] 2.2 GREEN: implementar las tres funciones reutilizando `calcularHorasVendidasTotales`, `calcularHorasRealesTotales` y `calcularConsumoHoras`, con el ciclo calculado sobre `fecha_ingreso`→`fecha_entrega`
- [ ] 2.3 TRIANGULATE: cubrir horas vendidas totales `0` (eficiencia `null`), cartera vacía (conteos en cero, ciclo `null`), un solo estado presente y el ciclo de dos OPs promediado
- [ ] 2.4 REFACTOR: confirmar que el ciclo no consulta fechas de imputación ni de ejecución y que no se reimplementan fórmulas (RN-DASH-02, RN-GLOBAL-02)

## 3. Promedio por etapa (TDD)

- [ ] 3.1 RED: escribir tests puros para `promedioPorEtapa` que agrupe filas de `comparativaPorEtapa` por nombre de etapa e incluya el bucket `Sin etapa` (RN-HORAS-05, RN-DASH-03)
- [ ] 3.2 GREEN: implementar `promedioPorEtapa` con totales, cantidad de OPs y promedios por OP usando `dividir` (escala 2, `null` cuando el divisor es `0`)
- [ ] 3.3 TRIANGULATE: cubrir la misma etapa en dos OPs, una etapa en una sola OP, OP sin etapas que no genera fila artificial, promedio sin divisor y cartera vacía (RN-GLOBAL-03)
- [ ] 3.4 REFACTOR: verificar que no se reimplementan sumas/porcentajes y que el orden de las etapas es estable y determinista (RN-GLOBAL-02)

## 4. Filas de desvío por OP (TDD)

- [ ] 4.1 RED: escribir tests puros para `filaDesvioOp` con las nueve columnas del contrato, verificando ahorro, pérdida, horas vendidas `0`, plano/cliente `null` y OP sin etapas (HU-21, RN-GLOBAL-03)
- [ ] 4.2 GREEN: implementar `filaDesvioOp` componiendo `construirTarjetaOrden`, `calcularDesvioHoras`, `porcentajeConsumo` canónico y `margenReal`, con `estado` tomado del semáforo
- [ ] 4.3 TRIANGULATE: cubrir `desvioPorcentaje = 100 - porcentajeConsumo` en ambos signos, `null` con vendidas `0` y `margenNeto` con tasa global inyectada y tasa `0`
- [ ] 4.4 REFACTOR: confirmar que la fila no persiste ni duplica fórmulas de horas, margen o semáforo (R2, R3, RN-GLOBAL-02)

## 5. Ordenamiento de filas (TDD)

- [ ] 5.1 RED: escribir tests puros para `ordenarFilasDesvio` por cada una de las nueve columnas en `asc` y `desc`, con desempate por `numeroOp` y orden por defecto `numeroOp asc` (HU-21, RN-DASH-01)
- [ ] 5.2 GREEN: implementar `ordenarFilasDesvio` comparando columnas numéricas con `comparar` y columnas de texto de forma lexicográfica estable
- [ ] 5.3 TRIANGULATE: cubrir comparación decimal (`"9.00"` < `"10.00"` < `"100.00"`), valores `null` en `cliente`/`codigoPlano`, empate total y colección vacía
- [ ] 5.4 REFACTOR: verificar que el orden es reproducible y que no se recalcula ningún derivado al ordenar

## 6. Contrato HTTP del dashboard (TDD)

- [ ] 6.1 RED: escribir tests del puerto `DashboardRepository` (`listarParaDashboard` de solo lectura) y del caso de uso `getDashboard` con filtro por `fecha_entrega` inclusivo, filtro por estado derivado y cartera vacía (RN-DASH-02)
- [ ] 6.2 GREEN: crear `backend/src/features/dashboard/application/ports/DashboardRepository.ts`, el adaptador `backend/src/features/dashboard/prisma/PrismaDashboardRepository.ts` (solo `findMany` con `include`) y el caso de uso `getDashboard` cableado en `backend/src/shared/dependencias.ts`
- [ ] 6.3 RED: escribir tests unitarios de los esquemas Zod de `GET /api/dashboard` (fechas válidas, `fechaDesde <= fechaHasta`, `estado`, `ordenarPor` y `orden`) con HTTP 422 ante valores inválidos (R9)
- [ ] 6.4 GREEN: implementar `backend/src/features/dashboard/http/esquemas.ts` con Zod y `z.toJSONSchema`, y `backend/src/features/dashboard/http/registrarRutas.ts` que responda `{ kpis, promediosPorEtapa, filas }` delegando el orden en el dominio
- [ ] 6.5 TRIANGULATE: cubrir orden solicitado por parámetro, columnas de orden inválidas, estado inválido y rango invertido; registrar la ruta en el bootstrap de Fastify
- [ ] 6.6 REFACTOR: confirmar que no hay cálculo de negocio en handler/adaptador, que no existen escrituras y que el adaptador no persiste agregados (R2, R3, RN-GLOBAL-02)

## 7. Integración contra PostgreSQL real

- [ ] 7.1 RED: escribir tests de integración en `backend/test/dashboard-datos/` con `@testcontainers/postgresql` (`postgres:18.7`) que siembren OPs en los bordes de `fecha_entrega` y verifiquen inclusión/exclusión (R10)
- [ ] 7.2 GREEN: cubrir filtro por estado derivado, orden por las columnas expuestas y forma completa de la respuesta `{ kpis, promediosPorEtapa, filas }`
- [ ] 7.3 TRIANGULATE: cubrir cartera vacía, OP sin etapas y OP con `codigo_plano`/cliente `null` contra la base real, sin mocks de PostgreSQL
- [ ] 7.4 REFACTOR: agregar el test de `information_schema.columns` que asegura la ausencia de columnas de agregados en `ordenes_trabajo` (R3)

## 8. Trazabilidad de reglas y verificación del change

- [ ] 8.1 RED: armar la matriz de cobertura RN-DASH-01..03, RN-GLOBAL-02 y RN-GLOBAL-03 con al menos dos casos por regla y la etiqueta RN en cada test (RN-GLOBAL-04)
- [ ] 8.2 GREEN: completar los casos faltantes sin agregar lógica de producción nueva
- [ ] 8.3 TRIANGULATE: verificar la reutilización de RN-HORAS, RN-MARGEN, RN-AVANCE y RN-SEMAFORO sin duplicar nombres ni fórmulas
- [ ] 8.4 REFACTOR: ejecutar tests de dominio y backend y los typechecks de los tres workspaces sin build ni UI (R1)
- [ ] 8.5 Ejecutar `openspec validate dashboard-datos --strict` y registrar la evidencia RED/GREEN/TRIANGULATE/REFACTOR en `apply-progress.md`
