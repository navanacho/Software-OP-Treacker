# dashboard-ui Specification

## Purpose
Define la vista `/dashboard` de Velco (HU-21): consulta tipada de `GET /api/dashboard`, composición container/presentacional sin recálculo de dominio en UI, tarjetas KPI globales, tabla de OPs con desvío y estados de carga/vacío/error.

## Requirements

### Requirement: Cliente HTTP y hook de consulta del dashboard

La vista `/dashboard` DEBE (SHALL) obtener sus datos exclusivamente de `GET /api/dashboard` mediante un cliente HTTP en `frontend/src/shared/domain-client/` que valide la respuesta con un esquema Zod (`{ kpis, promediosPorEtapa, filas }`) y un hook de TanStack Query (`useDashboard`) que reenvíe los filtros `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor` y `orden` como query string. La vista NO DEBE (SHALL NOT) inventar ni recalcular campos ausentes del contrato de C-17.

#### Scenario: Filtro de estado enviado como query

- **WHEN** el usuario selecciona el estado `Atrasado`
- **THEN** el hook consulta `GET /api/dashboard` incluyendo `estado=Atrasado` en la URL

#### Scenario: Respuesta validada con Zod

- **WHEN** el servidor devuelve una respuesta con la forma `{ kpis, promediosPorEtapa, filas }`
- **THEN** el cliente la valida y la expone tipada, y una respuesta invǭlida se trata como error de consulta

#### Scenario: Orden solicitado a la API

- **WHEN** el usuario ordena por `horasReales` descendente
- **THEN** la consulta incluye `ordenarPor=horasReales&orden=desc`

### Requirement: Vista container/presentational sin cǭlculo de dominio

La pǭgina `/dashboard` DEBE (SHALL) separar un contenedor que carga datos (hook + estado de filtros) de componentes presentacionales que solo renderizan el DTO. Los componentes DEBEN (SHALL) mostrar los valores derivados tal como llegan del DTO (por ejemplo `horasVendidas`, `desvioHoras`, `desvioPorcentaje`, `margenNeto`) y NO DEBEN (SHALL NOT) importar funciones de cǭlculo del dominio ni reimplementar sumas, porcentajes, semǭforos o mǭrgenes en React (RN-GLOBAL-02, RN-DASH-03, R2/R3).

#### Scenario: Cifras renderizadas tal como llegan

- **WHEN** una fila trae `horasVendidas = "120.00"`, `horasReales = "90.00"` y `desvioPorcentaje = "25.00"`
- **THEN** la tabla muestra esos valores sin recalcularlos en el componente

#### Scenario: Componente presentacional puro

- **WHEN** se renderiza la tabla de OPs con un DTO fijo
- **THEN** produce el mismo resultado sin acceder a contexto de TanStack Query ni a servicios HTTP

### Requirement: Tarjetas KPI con las cuatro mǸtricas globales

La vista DEBE (SHALL) renderizar cuatro tarjetas KPI visibles para `gananciaNetaTotal`, `totalOrdenesActivas`, `horasRealesDelMes` y `margenPromedio`, etiquetadas con la nomenclatura de negocio de `Docs/design_system_velco.md` ��5 (Ganancia neta total, ��rdenes activas, Horas reales del mes, Margen promedio). La vista DEBE (SHALL) exponer el per��odo consultado y mostrar el valor `0`/`"0.00"` cuando el DTO lo indique, sin ocultar la tarjeta.

#### Scenario: KPIs renderizados

- **WHEN** el DTO trae `kpis.totalOrdenesActivas = 12` y `kpis.margenPromedio = "18.50"`
- **THEN** se muestran cuatro tarjetas y las de ��rdenes activas y Margen promedio exhiben `12` y `18.50` (o su formato visual equivalente) sin recalcular

#### Scenario: Per��odo sin datos

- **WHEN** el DTO trae ceros en las cuatro mǸtricas
- **THEN** las cuatro tarjetas siguen visibles mostrando `0`/`"0.00"` y la vista permanece operable

### Requirement: Tabla de OPs con desviaci��n

La vista DEBE (SHALL) renderizar una tabla de OPs con columnas para `numeroOp`, cliente, `horasVendidas` (H. cotizadas), `horasReales` (H. reales), desviaci��n (`desvioHoras` y/o `desvioPorcentaje`) y `margenNeto`. Cuando `cliente` sea `null` DEBE (SHALL) mostrar un placeholder neutro (por ejemplo `Sin cliente`) sin error. Cuando el backend omita `margenNeto`/`desvioPorcentaje` por falta de insumo (DD-12) la celda DEBE (SHALL) mostrar un indicador de no disponible, no `0`.

#### Scenario: Fila con margen y desv��o disponibles

- **WHEN** una fila trae `margenNeto = "1500.00"` y `desvioPorcentaje = "25.00"`
- **THEN** la tabla muestra el margen y la desviaci��n de esa fila

#### Scenario: Fila con margen no disponible

- **WHEN** una fila trae `margenNeto = null` porque la OP no tiene valor hora
- **THEN** la celda de margen muestra un indicador de no disponible y no el valor `0`

#### Scenario: Cliente ausente

- **WHEN** una fila trae `cliente = null`
- **THEN** la celda de cliente muestra un placeholder neutro y la fila se renderiza

### Requirement: Estados de carga, vac��o y error

La vista DEBE (SHALL) mostrar un estado de carga mientras la consulta estǭ pendiente, un estado vac��o cuando `filas` llega vac��o, y un estado de error recuperable cuando la consulta falla. En ningǧn caso DEBE (SHALL) romper la navegaci��n ni mostrar una tabla vac��a sin contexto.

#### Scenario: Carga inicial

- **WHEN** la consulta del dashboard estǭ en curso
- **THEN** se muestra un indicador de carga y no la tabla vac��a

#### Scenario: Sin OPs en el per��odo

- **WHEN** la consulta responde con `filas: []`
- **THEN** se muestra un estado vac��o expl��cito

#### Scenario: Error de red o validaci��n

- **WHEN** la consulta falla o la respuesta no supera la validaci��n Zod
- **THEN** se muestra un mensaje de error y una acci��n de reintento
