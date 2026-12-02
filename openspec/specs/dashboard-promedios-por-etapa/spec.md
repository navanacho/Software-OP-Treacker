# dashboard-promedios-por-etapa Specification

## Purpose
TBD - created by archiving change dashboard-datos. Update Purpose after archive.
## Requirements
### Requirement: Promedio por etapa agrupado por nombre

`packages/domain/src/dashboard/` DEBE (SHALL) exponer la función pura `promedioPorEtapa`, reexportada desde `packages/domain/src/index.ts`, que agregue las filas producidas por `comparativaPorEtapa` agrupándolas por `nombreEtapa` normalizado —los `etapas_orden.id` son por OP y no identifican la misma etapa lógica entre OPs— e incluya el bucket `Sin etapa` cuando exista. Por cada etapa DEBE (SHALL) devolver totales de horas vendidas y reales, la cantidad de OPs que contienen esa etapa y el promedio por OP de horas vendidas y reales, calculados con división decimal exacta y sin `number` (HU-21, RN-DASH-03, R9).

#### Scenario: Misma etapa en dos OPs

- **WHEN** dos OPs tienen la etapa `Soldadura` con horas reales `10.00` y `20.00`
- **THEN** la fila de `Soldadura` reporta `horasRealesTotales = "30.00"`, `cantidadOps = 2` y `horasRealesPromedio = "15.00"`

#### Scenario: Bucket sin etapa preservado

- **WHEN** existen partes imputados con `etapaId: null`
- **THEN** el agregado incluye una fila `Sin etapa` con sus totales y promedio, sin imputarlos a ninguna etapa real (RN-HORAS-05)

#### Scenario: Una etapa presente solo en una OP

- **WHEN** la etapa `Pintura` aparece en una única OP de la cartera
- **THEN** su promedio por OP coincide con sus totales y `cantidadOps = 1`

### Requirement: Reutilización y división por cero en promedios

`promedioPorEtapa` DEBE (SHALL) reutilizar `comparativaPorEtapa` y las reglas canónicas de horas; NO DEBE (SHALL NOT) reimplementar sumas ni porcentajes. Cuando el divisor de un promedio sea `0` DEBE (SHALL) devolver `null` para ese promedio, sin división por cero ni excepción (RN-HORAS-06, RN-GLOBAL-02). Una OP sin etapas ni partes NO DEBE (SHALL NOT) generar una fila artificial y no debe impedir el cálculo de las etapas de las demás OPs (RN-GLOBAL-03).

#### Scenario: OP sin etapas no genera fila artificial

- **WHEN** una OP no tiene etapas ni partes y la cartera tiene otra OP con la etapa `Corte`
- **THEN** el resultado contiene `Corte` y no contiene ninguna fila `Sin etapa` vacía por la OP sin datos

#### Scenario: Promedio sin divisor

- **WHEN** una etapa agregada tiene cantidad de OPs `0`
- **THEN** sus promedios son `null` y no se lanza excepción

#### Scenario: Sin OPs

- **WHEN** la cartera filtrada está vacía
- **THEN** `promedioPorEtapa` devuelve una colección vacía
