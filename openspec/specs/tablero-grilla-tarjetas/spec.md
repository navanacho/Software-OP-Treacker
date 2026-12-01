# tablero-grilla-tarjetas Specification

## Purpose
TBD - created by archiving change tablero-visual. Update Purpose after archive.
## Requirements
### Requirement: Grilla única de tarjetas autocontenidas

La SPA DEBE (SHALL) renderizar el arreglo `ops` de `GET /api/ops` como una grilla única con una tarjeta por `TarjetaOrdenDTO`. NO DEBE (SHALL NOT) agrupar las tarjetas en columnas por etapa ni ofrecer un control manual del porcentaje de avance (HU-05, HU-07, RN-GLOBAL-01, R3).

#### Scenario: Una tarjeta por OP en un único contenedor

- **WHEN** el tablero recibe un envelope con tres elementos en `ops`
- **THEN** se renderizan tres tarjetas dentro de un único contenedor de grilla y no se crea ningún contenedor de columna por etapa

#### Scenario: Tarjeta autocontenida

- **WHEN** se inspecciona una tarjeta del tablero
- **THEN** muestra `numeroOp`, `clienteNombre`, `descripcionPieza`, su lista de `etapas`, los derivados del DTO y el indicador de horas `Horas Reales / Horas Vendidas` sin depender del estado de otras tarjetas

#### Scenario: Ausencia de slider de avance

- **WHEN** se inspecciona una tarjeta con `avance` parcial
- **THEN** el avance se muestra como texto o barra de solo lectura y NO existe un `input` de tipo `range` ni otro control editable que permita cambiar el porcentaje

### Requirement: Derivados renderizados tal como vienen del dominio

El frontend DEBE (SHALL) mostrar `semaforo`, `avance`, `diasRestantes`, `etiquetaPlazo`, `horasVendidasTotales`, `horasRealesTotales`, `porcentajeConsumo` y `alertaDesvio` exactamente como llegan en `TarjetaOrdenDTO`. NO DEBE (SHALL NOT) invocar `calcularSemaforo`, `diasRestantes`, `etapaAhora`, `construirTarjetaOrden`, `calcularHorasVendidasTotales`, `calcularHorasRealesTotales`, `calcularConsumoHoras`, `evaluarAlertaDesvio`, ni comparar fechas, porcentajes u horas para obtener el estado (RN-GLOBAL-02, RN-GLOBAL-04, RN-SEMAFORO-01..06, RN-HORAS-03/04/06, C-11, C-12).

#### Scenario: Semáforo en los cuatro estados

- **WHEN** el tablero recibe tarjetas con `semaforo` `Terminado`, `Atrasado`, `En riesgo` y `En plazo`
- **THEN** cada tarjeta aplica la clase visual correspondiente —gris, rojo, amarillo y verde respectivamente— sin evaluar fechas ni avances en el componente

#### Scenario: Etiqueta de plazo literal

- **WHEN** una tarjeta trae `etiquetaPlazo` `"Faltan 2 días"` y `diasRestantes` `2`
- **THEN** la tarjeta muestra ese texto y ese número sin reformularlos ni recalcularlos

#### Scenario: Barra de horas desde DTO

- **WHEN** una tarjeta trae `horasVendidasTotales: "40.00"` y `horasRealesTotales: "32.00"`
- **THEN** la tarjeta muestra `32.00 / 40.00` (o formato equivalente de solo lectura) usando esos campos del DTO, sin sumar partes ni etapas en React

#### Scenario: Sin lógica de cálculo en el feature

- **WHEN** se inspeccionan los archivos de `frontend/src/features/tablero/` y `frontend/src/shared/domain-client/`
- **THEN** no aparecen imports de funciones de cálculo del dominio ni comparaciones entre fechas u horas, y los derivados —incluidos `porcentajeConsumo` y `alertaDesvio`— se leen sólo como propiedades del DTO

#### Scenario: Termómetro con porcentaje de consumo

- **WHEN** una tarjeta trae `horasRealesTotales: "32.00"`, `horasVendidasTotales: "40.00"` y `porcentajeConsumo: "80.00"`
- **THEN** la tarjeta muestra `32.00 / 40.00 — 80%` junto a la barra de solo lectura, usando el porcentaje del DTO y sin dividir los totales en React

#### Scenario: Alerta de desvío en la tarjeta

- **WHEN** una tarjeta trae `alertaDesvio: true`
- **THEN** la tarjeta muestra un badge con texto *Alerta de desvío de horas* y `role="status"`, sin evaluar el umbral 15 en el componente

#### Scenario: Consumo nulo sin artefactos numéricos

- **WHEN** una tarjeta trae `porcentajeConsumo: null` porque `horasVendidasTotales` es `"0.00"`
- **THEN** el termómetro muestra `—` en lugar del porcentaje y NO aparece `NaN`, `Infinity` ni `0.00%`; el badge depende únicamente de `alertaDesvio`

### Requirement: KPIs superiores y estética industrial

El tablero DEBE (SHALL) mostrar los KPIs superiores a partir de `kpis.total` y de los cuatro valores de `kpis.porEstado`, con franja amarilla/negra y tipografía condensada definidas en CSS Modules y `global.css`, sin incorporar dependencias nuevas (HU-05, DD-01).

#### Scenario: Conteo por estado del semáforo

- **WHEN** `kpis.total` es `4` y `kpis.porEstado` contiene dos `En plazo`, un `Atrasado`, un `Terminado` y cero `En riesgo`
- **THEN** el encabezado muestra el total y los cuatro conteos con esos valores

#### Scenario: Tablero sin OPs

- **WHEN** `kpis.total` es `0` y `ops` está vacío
- **THEN** los KPIs se muestran en cero y la grilla no renderiza tarjetas

#### Scenario: Identidad visual del prototipo

- **WHEN** se renderiza el encabezado del tablero
- **THEN** está presente la franja amarilla/negra, la grilla aplica la pila de fuentes condensadas y no se han agregado librerías de estilos ni fuentes externas

### Requirement: Accesos de descarga en cada tarjeta

Cada tarjeta autocontenida DEBE (SHALL) ofrecer *Descargar Costeo* y *Descargar OP* para su `id`, apoyándose en el mismo contrato HTTP que el detalle. Las acciones NO DEBEN (SHALL NOT) crear columnas, modificar derivados del DTO, generar un `.xlsx` en el cliente ni reintentar automáticamente (HU-20A/B, RN-EXPORT-01/06, R6, RN-GLOBAL-02).

#### Scenario: Dos accesos por tarjeta

- **WHEN** se inspecciona una tarjeta del tablero
- **THEN** muestra *Descargar Costeo* y *Descargar OP* junto a *Ver detalle* y *Cargar horas*, sin columnas Kanban ni control de avance

#### Scenario: Descarga aislada por tarjeta

- **WHEN** se pulsa *Descargar OP* en la segunda tarjeta de una grilla de tres
- **THEN** la petición usa el `id` de esa segunda tarjeta y ninguna otra tarjeta cambia de estado ni dispara petición

#### Scenario: Sin cálculo ni archivo local en la tarjeta

- **WHEN** se inspecciona el componente de tarjeta y su feature
- **THEN** los derivados siguen leyéndose del DTO, no se suman horas ni se genera un workbook en el navegador
