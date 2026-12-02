# dashboard-api Specification

## Purpose
TBD - created by archiving change dashboard-datos. Update Purpose after archive.
## Requirements
### Requirement: Puerto y adaptador de lectura del dashboard

El backend DEBE (SHALL) definir el puerto `DashboardRepository` con una única operación de lectura `listarParaDashboard()` que devuelva, por OP, cabecera, cliente, etapas, partes de horas y materiales, y DEBE (SHALL) implementarlo con un adaptador Prisma de solo lectura en `backend/src/features/dashboard/prisma/`. El puerto NO DEBE (SHALL NOT) tener operaciones de escritura y el adaptador NO DEBE (SHALL NOT) persistir agregados ni columnas derivadas; el semáforo, el avance, los totales de horas, el desvío, el porcentaje y el margen DEBEN (SHALL) derivarse en el dominio y el caso de uso (RN-DASH-03, RN-GLOBAL-02, R2, R3).

#### Scenario: Lectura sin escritura

- **WHEN** se inspecciona el adaptador `PrismaDashboardRepository`
- **THEN** solo ejecuta lecturas (por ejemplo `findMany` con `include`) y no existe ningún `create`, `update`, `delete` ni `upsert`

#### Scenario: Ausencia de columnas derivadas persistidas

- **WHEN** se consulta `information_schema.columns` para `ordenes_trabajo`
- **THEN** no existen columnas de agregados del dashboard como avance, horas totales, desvío, margen o conteo por estado (R3)

### Requirement: Caso de uso getDashboard con filtro por fecha comprometida y estado

El backend DEBE (SHALL) implementar el caso de uso `getDashboard({ fechaDesde, fechaHasta, estado })` en `backend/src/features/dashboard/application/` que lea la cartera, derive los valores con el dominio, filtre por `fecha_entrega` (fecha comprometida, con bordes `>=`/`<=`) y por el estado derivado, y componga `{ kpis, promediosPorEtapa, filas }`. El filtro de período DEBE (SHALL) significar «entregas prometidas en el rango» y NO DEBE (SHALL NOT) filtrar por fecha de imputación ni de ejecución (RN-DASH-02). Sin coincidencias DEBE (SHALL) devolver KPIs en cero, promedios vacíos y filas vacías, sin error.

#### Scenario: Sin filtros

- **WHEN** se invoca el caso de uso sin `fechaDesde`, `fechaHasta` ni `estado`
- **THEN** devuelve todas las OPs con sus KPIs, promedios por etapa y filas derivadas

#### Scenario: Bordes de fecha comprometida inclusivos

- **WHEN** una OP tiene `fecha_entrega` exactamente igual a `fechaDesde` o a `fechaHasta`
- **THEN** la OP se incluye en el resultado porque los bordes son inclusivos

#### Scenario: Filtro por estado derivado

- **WHEN** se filtra por `estado = "Atrasado"`
- **THEN** solo se devuelven las filas cuyo semáforo canónico es `Atrasado`, y los KPIs y promedios se calculan sobre ese subconjunto, sin comparar fechas en el handler

#### Scenario: Sin resultados

- **WHEN** ninguna OP cae en el rango y estado pedidos
- **THEN** la respuesta es válida con `filas` vacío, `promediosPorEtapa` vacío y KPIs en cero, sin error de servidor

### Requirement: Endpoint GET /api/dashboard con contrato estable

El backend DEBE (SHALL) exponer `GET /api/dashboard` que devuelva `{ kpis, promediosPorEtapa, filas }` con los campos del DTO de salida definidos por esquemas Zod, cada fila con `numeroOp`, `codigoPlano`, `cliente`, `estado`, `horasVendidas`, `horasReales`, `desvioHoras`, `desvioPorcentaje` y `margenNeto`. El endpoint DEBE (SHALL) aceptar los query params `fechaDesde`, `fechaHasta`, `estado`, `ordenarPor` y `orden`, delegar el ordenamiento en `ordenarFilasDesvio` y usar `numeroOp` ascendente por defecto (HU-21, RN-DASH-01). Los esquemas JSON DEBEN (SHALL) generarse con `z.toJSONSchema` para la documentación de la API.

#### Scenario: Respuesta con el contrato completo

- **WHEN** se envía `GET /api/dashboard`
- **THEN** la respuesta tiene código 200 y el cuerpo contiene `kpis`, `promediosPorEtapa` y `filas`, y cada fila expone las nueve columnas del contrato

#### Scenario: Orden solicitado por parámetro

- **WHEN** se envía `GET /api/dashboard?ordenarPor=horasReales&orden=desc`
- **THEN** las filas se devuelven ordenadas por horas reales descendente con desempate por `numeroOp`

#### Scenario: Cartera vacía

- **WHEN** no hay OPs que cumplan el filtro
- **THEN** la respuesta tiene código 200 con `filas` vacío y KPIs en cero

### Requirement: Validación de frontera del endpoint

La ruta DEBE (SHALL) validar el query string con esquemas Zod antes de invocar el caso de uso: fechas en formato `YYYY-MM-DD` con calendario válido, `fechaDesde <= fechaHasta`, `estado` restringido a los cuatro valores de `EstadoSemaforo`, `ordenarPor` restringido a las nueve columnas y `orden` restringido a `asc`/`desc`. Ante un valor inválido DEBE (SHALL) responder HTTP 422 sin ejecutar reglas de negocio ni consultar la base de datos (R9).

#### Scenario: Rango de fechas invertido

- **WHEN** se envía `fechaDesde` posterior a `fechaHasta`
- **THEN** la respuesta es HTTP 422 y no se ejecuta el caso de uso

#### Scenario: Estado inválido

- **WHEN** se envía `estado` fuera del conjunto de `EstadoSemaforo`
- **THEN** la respuesta es HTTP 422 con el detalle de validación

#### Scenario: Columna de orden inválida

- **WHEN** se envía `ordenarPor` con un valor que no es una de las nueve columnas
- **THEN** la respuesta es HTTP 422 y no se ordena ni se consulta la base de datos
