## ADDED Requirements

### Requirement: Cliente HTTP y hook de consulta del dashboard

La vista `/dashboard` DEBE (SHALL) obtener sus datos exclusivamente de `GET /api/dashboard` mediante un cliente HTTP en `frontend/src/shared/domain-client/` que valide la respuesta con un esquema Zod (`{ kpis, promediosPorEtapa, filas }`) y un hook de TanStack Query (`useDashboard`) que reenvíe los filtros `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor` y `orden` como query string. La vista NO DEBE (SHALL NOT) inventar ni recalcular campos ausentes del contrato de C-17.

#### Scenario: Filtro de estado enviado como query

- **WHEN** el usuario selecciona el estado `Atrasado`
- **THEN** el hook consulta `GET /api/dashboard` incluyendo `estado=Atrasado` en la URL

#### Scenario: Respuesta validada con Zod

- **WHEN** el servidor devuelve una respuesta con la forma `{ kpis, promediosPorEtapa, filas }`
- **THEN** el cliente la valida y la expone tipada, y una respuesta inválida se trata como error de consulta

#### Scenario: Orden solicitado a la API

- **WHEN** el usuario ordena por `horasReales` descendente
- **THEN** la consulta incluye `ordenarPor=horasReales&orden=desc`

### Requirement: Vista container/presentational sin cálculo de dominio

La página `/dashboard` DEBE (SHALL) separar un contenedor que carga datos (hook + estado de filtros) de componentes presentacionales que solo renderizan el DTO. Los componentes DEBEN (SHALL) mostrar los valores derivados tal como llegan del DTO (por ejemplo `horasVendidas`, `desvioHoras`, `desvioPorcentaje`, `margenNeto`) y NO DEBEN (SHALL NOT) importar funciones de cálculo del dominio ni reimplementar sumas, porcentajes, semáforos o márgenes en React (RN-GLOBAL-02, RN-DASH-03, R2/R3).

#### Scenario: Cifras renderizadas tal como llegan

- **WHEN** una fila trae `horasVendidas = "120.00"`, `horasReales = "90.00"` y `desvioPorcentaje = "25.00"`
- **THEN** la tabla muestra esos valores sin recalcularlos en el componente

#### Scenario: Sin lógica de negocio local

- **WHEN** se inspeccionan los componentes de `frontend/src/features/dashboard/`
- **THEN** no importan funciones de cálculo de dominio ni contienen fórmulas de semáforo, horas, desvío o margen

### Requirement: Tarjetas KPI y promedios por etapa con barras comparativas

La vista DEBE (SHALL) renderizar tarjetas KPI con las horas vendidas totales, horas reales totales, eficiencia global, tiempo promedio de ciclo y el conteo por estado provenientes de `kpis`, y una sección de promedios por etapa a partir de `promediosPorEtapa` con barras comparativas de horas vendidas frente a horas reales por etapa. Cuando un indicador llegue en `null` (por ejemplo eficiencia o promedio), la vista DEBE (SHALL) mostrar un texto de ausencia de dato (`—` o equivalente) sin lanzar excepción.

#### Scenario: KPIs globales visibles

- **WHEN** `kpis` trae `horasVendidasTotales = "120.00"`, `horasRealesTotales = "90.00"` y `eficienciaGlobal = "75.00"`
- **THEN** las tarjetas KPI muestran `120.00`, `90.00` y `75.00` con `tabular-nums`

#### Scenario: Indicador nulo sin excepción

- **WHEN** `eficienciaGlobal` o un promedio por etapa llega en `null`
- **THEN** la tarjeta o fila muestra un marcador de ausencia (`—`) y la vista no rompe

#### Scenario: Barras comparativas por etapa

- **WHEN** `promediosPorEtapa` contiene una etapa con horas vendidas y reales
- **THEN** se dibuja una barra comparativa de vendidas frente a reales proporcional a esos valores, sin recalcular totales

### Requirement: Tabla consolidada de desvíos ordenable con badge de plano

La vista DEBE (SHALL) mostrar una tabla con `N° OP`, `ID Plano`, `Cliente`, `Estado`, `Horas Vendidas`, `Horas Reales`, `Desvío (hs)`, `Desvío (%)` y `Margen Neto`. La columna `ID Plano` DEBE (SHALL) usar un badge que muestre `Plano: <codigo>` cuando `codigoPlano` no es `null` y `Sin plano` cuando es `null`. Las cabeceras ordenables DEBEN (SHALL) delegar el orden en la API vía `ordenarPor`/`orden` (estado por defecto `numeroOp asc`) usando un control accesible con `aria-sort`; el cliente solo PUEDE (MAY) reordenar localmente como optimización de UI, sin recalcular valores derivados (OQ-4).

#### Scenario: Ordenar desde la cabecera

- **WHEN** el usuario activa la cabecera `Horas Reales`
- **THEN** la consulta envía `ordenarPor=horasReales` y alterna `orden` entre `asc` y `desc`, y la cabecera refleja `aria-sort`

#### Scenario: Badge de plano

- **WHEN** una fila tiene `codigoPlano = "PL-2026-045"` y otra tiene `codigoPlano = null`
- **THEN** la primera muestra `Plano: PL-2026-045` y la segunda `Sin plano`

#### Scenario: Cifras alineadas y desvío negativo resaltado

- **WHEN** una fila tiene `desvioHoras` o `desvioPorcentaje` negativos
- **THEN** las celdas numéricas se alinean a la derecha con `tabular-nums` y el desvío negativo se distingue visualmente con el token semántico correspondiente

### Requirement: Filtros de período `Fecha comprometida` y estado

La vista DEBE (SHALL) ofrecer un filtro de período rotulado explícitamente `Fecha comprometida` (envía `fechaDesde`/`fechaHasta`) y un filtro de estado. El filtro de estado DEBE (SHALL) usar los cuatro valores de `EstadoSemaforo` (`Terminado`, `Atrasado`, `En riesgo`, `En plazo`) más la opción `Todas` (sin filtro), alineado con el contrato de la API. La agrupación presentacional de HU-21 (`Terminadas = Terminado`; `Activas = Atrasado + En riesgo + En plazo`) DEBE (SHALL) reflejarse como rótulo/leyenda sin introducir un filtro OR que la API no soporta (OQ-1).

#### Scenario: Etiqueta del período

- **WHEN** se renderiza el filtro de fechas
- **THEN** su etiqueta visible es `Fecha comprometida` y envía `fechaDesde` y `fechaHasta` al cambiar el rango

#### Scenario: Filtro de estado por semáforo

- **WHEN** el usuario selecciona el estado `En riesgo`
- **THEN** la consulta envía `estado=En riesgo` y la opción `Todas` no envía el parámetro `estado`

#### Scenario: Agrupación de HU-21 como presentación

- **WHEN** se documenta o rotula el filtro de estado
- **THEN** `Terminado` se presenta como `Terminadas` y `Atrasado`, `En riesgo` y `En plazo` como `Activas`, sin pedir a la API un filtro agrupado

### Requirement: Etiqueta y formato del desvío porcentual

La columna de desvío porcentual DEBE (SHALL) rotularse de forma consistente con el signo de ahorro del contrato de C-17 (`desvioPorcentaje = 100 - %consumo`, positivo = ahorro). La vista DEBE (SHALL) mostrar valores positivos como ahorro y negativos como pérdida (por ejemplo `%` con signo o leyenda `positivo = ahorro`), y `—` cuando el valor es `null` (horas vendidas cero). La vista NO DEBE (SHALL NOT) cambiar el signo ni recalcular el porcentaje (OQ-2).

#### Scenario: Ahorro positivo

- **WHEN** `desvioPorcentaje = "10.00"`
- **THEN** la celda muestra el valor como ahorro (signo/leyenda coherente) sin invertir el signo

#### Scenario: Pérdida negativa

- **WHEN** `desvioPorcentaje = "-25.00"`
- **THEN** la celda muestra el valor como pérdida y se resalta con el token semántico negativo

#### Scenario: Desvío porcentual nulo

- **WHEN** `desvioPorcentaje` es `null` por horas vendidas cero
- **THEN** la celda muestra `—` sin división por cero

### Requirement: Estados vacío y de error operativo

La vista DEBE (SHALL) mostrar un estado vacío cuando `filas` esté vacío (distinguiendo si hay filtros activos) y un estado de error operativo cuando la consulta falle, ambos con la estética industrial (franja amarilla/negra, tipografía condensada) y tokens. El error DEBE (SHALL) exponerse con `role="alert"` y ofrecer reintento; la franja de precaución DEBE (SHALL) ser decorativa (`aria-hidden`).

#### Scenario: Cartera vacía sin filtros

- **WHEN** la API devuelve `filas` vacío y no hay filtros activos
- **THEN** se muestra un estado vacío con un mensaje y una acción de recarga/alta según corresponda

#### Scenario: Error operativo con reintento

- **WHEN** la consulta falla
- **THEN** se muestra un mensaje con `role="alert"` y una acción de reintento que vuelve a consultar el endpoint
