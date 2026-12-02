## Why

C-11/C-12 dejaron los derivados de desvíos, costos y margen como reglas puras, y C-14/C-15 los consumen para exportar, pero el dashboard (HU-21) todavía no tiene capa de datos: no existen funciones de agregación puras ni un contrato HTTP estable. Sin C-17, la UI de C-18 tendría que recalcular KPIs, promedios y desvíos en React y duplicaría RN-HORAS, RN-MARGEN, RN-AVANCE y RN-SEMAFORO, rompiendo RN-GLOBAL-02/R3.

## What Changes

- Agregar funciones puras nuevas en `packages/domain/src/dashboard/`: `calcularKpisGlobales`, `conteoPorEstado`, `tiempoPromedioCiclo`, `promedioPorEtapa` y `filaDesvioOp`, más un ordenamiento puro de filas. Reutilizan las reglas canónicas ya existentes (`calcularHorasVendidasTotales`, `calcularHorasRealesTotales`, `calcularDesvioHoras`, `calcularConsumoHoras`, `comparativaPorEtapa`, `calcularSemaforo`, `margenReal`, `calcularAvance`) sin reimplementar fórmulas ni persistir agregados (R2, R3, RN-DASH-03, RN-GLOBAL-02).
- Filtrar por período sobre `fecha_entrega` (fecha comprometida): `fechaDesde`/`fechaHasta` significan entregas prometidas dentro del rango, con rótulo `Fecha comprometida`; NO filtran fecha de imputación ni fecha de ejecución (RN-DASH-02).
- Definir el puerto `DashboardRepository` y un adaptador Prisma de solo lectura; implementar el caso de uso `getDashboard({ fechaDesde, fechaHasta, estado })` en `backend/src/features/dashboard/application/`.
- Exponer `GET /api/dashboard` con respuesta `{ kpis, promediosPorEtapa, filas }`. Cada fila expone `numeroOp`, `codigoPlano`, `cliente`, `estado`, `horasVendidas`, `horasReales`, `desvioHoras`, `desvioPorcentaje` y `margenNeto`, y puede ordenarse por cualquiera de esas columnas.
- Definir esquemas Zod de request/response y un DTO de salida; la división por cero y las OP sin etapas se resuelven en el dominio, nunca en React (RN-GLOBAL-03).
- Cubrir con Vitest: unitarios de agregaciones y de orden (mínimo dos casos por regla, TDD) e integración contra PostgreSQL real para límites de fecha comprometida, filtro por estado, orden y ausencia de columnas persistidas (R1, R10).
- No incluir UI, tokens ni design system (eso es C-18); no persistir agregados ni crear columnas derivadas; no introducir auth/PIN/RBAC (R3, R5).

## Capabilities

### New Capabilities

- `dashboard-kpis-globales`: funciones puras de KPIs del dashboard —totales de horas vendidas/reales, eficiencia global, conteo de OPs por estado y tiempo promedio de ciclo en días— reutilizando los derivados canónicos y el filtro de fecha comprometida.
- `dashboard-promedios-por-etapa`: función pura `promedioPorEtapa` que agrega horas vendidas vs. reales y el promedio por etapa de fabricación, reutilizando `comparativaPorEtapa` y resolviendo OP sin etapas en el dominio.
- `dashboard-filas-desvio`: función pura `filaDesvioOp` que arma cada fila de la matriz consolidada (horas, desvío en horas y %, margen neto) reutilizando horas, margen y semáforo, más el ordenamiento determinista por cualquiera de las columnas expuestas.
- `dashboard-api`: contrato HTTP del dashboard —puerto `DashboardRepository`, adaptador Prisma de solo lectura, caso de uso `getDashboard`, endpoint `GET /api/dashboard`, esquemas Zod de request/response y DTO de salida.

### Modified Capabilities

<!-- Sin cambios de comportamiento en specs existentes: el filtro por fecha comprometida de `api-listado-ops` se reutiliza como criterio, no se modifica. -->

## Impact

- `packages/domain/src/dashboard/` (nuevo) y `packages/domain/src/index.ts`: funciones y tipos puros reexportados; sin Fastify, Prisma, React, `exceljs` ni `zod` (R2, R9).
- `backend/src/features/dashboard/{application,http,prisma}/` (nuevo): puerto `DashboardRepository`, adaptador `PrismaDashboardRepository` de solo lectura, caso de uso `getDashboard`, esquemas Zod y registro de la ruta.
- `backend/src/shared/dependencias.ts`: incorpora el puerto `dashboard` a `DependenciasApi` y lo cablea en `crearDependencias`.
- `backend/test/dashboard-datos/`: tests de integración contra PostgreSQL real (Testcontainers); tests unitarios de agregaciones y orden en `packages/domain`.
- Sin migraciones ni cambios de esquema: no se persisten agregados ni columnas derivadas (R3).
- Dependencias: C-08 y C-11 completados y archivados; habilita C-18 (`dashboard-ui-y-design-system`).
