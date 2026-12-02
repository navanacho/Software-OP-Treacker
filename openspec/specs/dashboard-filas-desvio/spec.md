# dashboard-filas-desvio Specification

## Purpose
TBD - created by archiving change dashboard-datos. Update Purpose after archive.
## Requirements
### Requirement: Fila consolidada de desvío por OP

`packages/domain/src/dashboard/` DEBE (SHALL) exponer la función pura `filaDesvioOp`, reexportada desde `packages/domain/src/index.ts`, que construya cada fila de la matriz consolidada con `numeroOp`, `codigoPlano` (nullable), `cliente` (nullable), `estado`, `horasVendidas`, `horasReales`, `desvioHoras`, `desvioPorcentaje` y `margenNeto`, todas las cantidades como cadena decimal exacta. `estado` DEBE (SHALL) provenir del semáforo canónico de la tarjeta y `horasVendidas`/`horasReales` de los totales canónicos; `desvioHoras` DEBE (SHALL) calcularse con `calcularDesvioHoras` (`vendidas - reales`, positivo = ahorro); `desvioPorcentaje` DEBE (SHALL) ser `100 - porcentajeConsumo` (positivo = ahorro) reutilizando `calcularConsumoHoras`; `margenNeto` DEBE (SHALL) calcularse con `margenReal` usando la tasa global inyectada. NO DEBE (SHALL NOT) reimplementar fórmulas ni persistir la fila (RN-DASH-03, RN-GLOBAL-02, R3).

#### Scenario: Fila con ahorro de horas

- **WHEN** una OP tiene `100.00` horas vendidas, `90.00` horas reales y un margen neto de `500.00`
- **THEN** la fila reporta `desvioHoras = "10.00"`, `desvioPorcentaje = "10.00"` y `margenNeto = "500.00"` con `estado` tomado del semáforo

#### Scenario: Fila con pérdida de horas

- **WHEN** una OP tiene `80.00` horas vendidas y `100.00` horas reales
- **THEN** la fila reporta `desvioHoras = "-20.00"` y `desvioPorcentaje = "-25.00"`

#### Scenario: Fila con horas vendidas cero

- **WHEN** una OP tiene `0.00` horas vendidas y horas reales positivas
- **THEN** `desvioPorcentaje` es `null` y `desvioHoras` es negativo, sin división por cero (RN-HORAS-06)

#### Scenario: OP sin etapas

- **WHEN** una OP no tiene etapas
- **THEN** la fila se construye igual con avance `0` y el semáforo resuelto por las reglas canónicas, sin lanzar excepción (RN-GLOBAL-03)

#### Scenario: Plano y cliente ausentes

- **WHEN** una OP no tiene `codigo_plano` ni cliente asociado
- **THEN** la fila reporta `codigoPlano = null` y `cliente = null` sin romper el contrato

### Requirement: Ordenamiento determinista por cualquiera de las columnas

`packages/domain/src/dashboard/` DEBE (SHALL) exponer la función pura `ordenarFilasDesvio(filas, clave, direccion)` que ordene las filas por cualquiera de las nueve columnas expuestas, comparando las columnas numéricas como decimal exacto con `comparar` y las columnas de texto con orden lexicográfico estable, aplicando `asc` o `desc` y usando `numeroOp` ascendente como desempate determinista. El orden por defecto del contrato DEBE (SHALL) ser `numeroOp` ascendente (HU-21, RN-DASH-01).

#### Scenario: Orden por horas reales descendente

- **WHEN** se ordena por `horasReales` en sentido `desc` sobre filas con `"9.00"`, `"10.00"` y `"100.00"`
- **THEN** el orden es `"100.00"`, `"10.00"`, `"9.00"`, respetando la comparación decimal y no la lexicográfica

#### Scenario: Orden por cliente ascendente

- **WHEN** se ordena por `cliente` en sentido `asc`
- **THEN** las filas quedan ordenadas por el nombre del cliente de forma estable

#### Scenario: Desempate por número de OP

- **WHEN** dos filas tienen el mismo valor en la columna de orden
- **THEN** se ordenan entre sí por `numeroOp` ascendente, de forma reproducible

#### Scenario: Orden por defecto

- **WHEN** la respuesta no especifica orden
- **THEN** las filas se devuelven por `numeroOp` ascendente
