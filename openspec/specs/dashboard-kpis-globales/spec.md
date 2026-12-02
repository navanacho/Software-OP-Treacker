# dashboard-kpis-globales Specification

## Purpose
TBD - created by archiving change dashboard-datos. Update Purpose after archive.
## Requirements
### Requirement: KPIs globales calculados en el dominio

`packages/domain/src/dashboard/` DEBE (SHALL) exponer las funciones puras `calcularKpisGlobales`, `conteoPorEstado` y `tiempoPromedioCiclo`, reexportadas desde `packages/domain/src/index.ts`, sin importar Fastify, Prisma, React ni `exceljs` (R2, R9). `calcularKpisGlobales` DEBE (SHALL) devolver las horas vendidas totales y las horas reales totales sumando las filas con `calcularHorasVendidasTotales` y `calcularHorasRealesTotales`, la eficiencia global con `calcularConsumoHoras`, el conteo por estado con `conteoPorEstado` y el tiempo promedio de ciclo con `tiempoPromedioCiclo`; NO DEBE (SHALL NOT) reimplementar sumas ni porcentajes (RN-DASH-03, RN-GLOBAL-02).

#### Scenario: Totales y eficiencia sobre varias OPs

- **WHEN** las filas de la cartera suman `120.00` horas vendidas y `90.00` horas reales
- **THEN** los KPIs reportan `horasVendidasTotales = "120.00"`, `horasRealesTotales = "90.00"` y `eficienciaGlobal = "75.00"` como cadenas decimales exactas

#### Scenario: Cartera con horas vendidas cero

- **WHEN** la cartera filtrada tiene horas vendidas totales `0.00`
- **THEN** `eficienciaGlobal` es `null`, sin división por cero ni excepción (RN-HORAS-06)

#### Scenario: Cartera vacía

- **WHEN** no hay OPs en el rango filtrado
- **THEN** los totales de horas son `"0.00"`, la eficiencia y el ciclo promedio son `null`, y el conteo por estado está en cero sin lanzar error (RN-GLOBAL-03)

### Requirement: Conteo de OPs por estado derivado

`conteoPorEstado` DEBE (SHALL) contar las OPs por cada valor de `EstadoSemaforo` (`Terminado`, `Atrasado`, `En riesgo`, `En plazo`), recibiendo esa colección de estados ya derivados por el semáforo canónico; NO DEBE (SHALL NOT) recalcular el semáforo, consultar fechas dentro del conteo ni persistir los conteos (RN-DASH-03, RN-GLOBAL-02, R3).

#### Scenario: Distribución por estado

- **WHEN** la cartera tiene dos OPs `En plazo`, una `Atrasado` y ninguna en los otros estados
- **THEN** el conteo reporta `En plazo = 2`, `Atrasado = 1`, `En riesgo = 0` y `Terminado = 0`, y la suma coincide con la cantidad de filas

#### Scenario: Sin OPs

- **WHEN** la cartera filtrada está vacía
- **THEN** las cuatro claves del conteo valen `0`

### Requirement: Tiempo promedio de ciclo por fecha comprometida

`tiempoPromedioCiclo` DEBE (SHALL) promediar la diferencia en días de calendario entre `fecha_ingreso` y `fecha_entrega` de las OPs del conjunto filtrado, usando exclusivamente fechas de planificación y nunca la fecha de imputación de horas ni la fecha de ejecución (RN-DASH-02). Con el conjunto vacío DEBE (SHALL) devolver `null`; con fechas inválidas DEBE (SHALL) tratar el aporte como `0` sin lanzar excepción (RN-GLOBAL-03). El promedio DEBE (SHALL) ser un número de días con parte decimal exacta.

#### Scenario: Promedio de dos ciclos

- **WHEN** dos OPs tienen ciclos de `10` y `20` días entre ingreso y entrega
- **THEN** `tiempoPromedioCiclo` devuelve `15`

#### Scenario: El ciclo no usa la fecha de imputación

- **WHEN** una OP tiene `fecha_ingreso` y `fecha_entrega` separadas por `7` días y registros de horas imputados en fechas muy distintas
- **THEN** el ciclo aportado sigue siendo `7` días y las fechas de los registros no se consultan

#### Scenario: Sin OPs en el rango

- **WHEN** el conjunto filtrado está vacío
- **THEN** `tiempoPromedioCiclo` devuelve `null`
