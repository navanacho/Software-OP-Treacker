# descargas-y-impresion-ui Specification

## Purpose
TBD - created by archiving change descargas-y-impresion-ui. Update Purpose after archive.
## Requirements
### Requirement: Accesos de descarga en tarjeta y detalle

El frontend DEBE (SHALL) ofrecer dos acciones independientes por OP —*Costeo* y *OP*— tanto en la tarjeta del tablero como en el detalle. Cada acción DEBE (SHALL) efectuar una única petición `GET /api/ops/:id/export?variante=costeo` u `variante=op` contra el contrato ya implementado, y NO DEBE (SHALL NOT) generar, ensamblar ni persistir un `.xlsx` en el navegador (RN-EXPORT-01, RN-EXPORT-06, R6, HU-20A/B, Flujo 6).

#### Scenario: Descargar costeo desde el detalle

- **WHEN** el usuario pulsa *Descargar Costeo* en el detalle de una OP
- **THEN** se realiza una petición a `/api/ops/<id>/export?variante=costeo`, sin pedir la variante `op` ni crear un workbook en el cliente

#### Scenario: Descargar OP desde la tarjeta

- **WHEN** el usuario pulsa *Descargar OP* en una tarjeta del tablero
- **THEN** se realiza una petición a `/api/ops/<id>/export?variante=op` con el `id` de esa tarjeta, sin afectar a las demás tarjetas

#### Scenario: Descargas independientes entre sí

- **WHEN** el usuario pulsa *Descargar Costeo* y después *Descargar OP* para la misma OP
- **THEN** se registran dos peticiones con variantes distintas y cada una completa su propio ciclo sin reutilizar el nombre, el estado de error ni el archivo de la otra

### Requirement: Nombre del archivo desde `Content-Disposition`

El cliente DEBE (SHALL) tomar el nombre del archivo exclusivamente del encabezado `Content-Disposition` de la respuesta 200, aceptando `filename="…"` y como respaldo `filename*=UTF-8''…`. DEBE (SHALL) rechazar encabezados ausentes, nombres vacíos, separadores `/`/`\` y segmentos `..`, y NO DEBE (SHALL NOT) construir el nombre con `numeroOp`, cliente ni literales `COSTEO_`/`OP_` en el frontend (RN-EXPORT-01, §Seguridad de la KB).

#### Scenario: Nombre provisto por el servidor

- **WHEN** la respuesta incluye `Content-Disposition: attachment; filename="COSTEO_1871_Metalúrgica.xlsx"`
- **THEN** el archivo se guarda exactamente con ese nombre, sin que el frontend lo derive de los datos de la OP

#### Scenario: Respaldo `filename*`

- **WHEN** la respuesta incluye `filename*=UTF-8''OP_1871_Metalurgica.xlsx` y no incluye `filename`
- **THEN** el archivo se guarda con ese nombre decodificado

#### Scenario: Encabezado ausente o inseguro

- **WHEN** la respuesta 200 no tiene `Content-Disposition` o el nombre contiene `..`, `/` o `\`
- **THEN** no se guarda ningún archivo y se muestra un mensaje de error accionable en `role="alert"`

#### Scenario: Sin rutas del servidor en la interfaz

- **WHEN** se inspecciona el nombre mostrado o guardado y los mensajes de la feature de descarga
- **THEN** no aparecen `EXCEL_TEMPLATES_DIR`, `EXCEL_UNC_BASE`, rutas absolutas ni la ruta UNC histórica

### Requirement: Vista de impresión limpia sin importes

El detalle DEBE (SHALL) ofrecer una acción *Imprimir / guardar PDF* que invoque `window.print()` una vez por clic sobre una proyección operativa de los mismos datos que `exportOp` consume con `incluirMargenes: false`: `numeroOp`, `codigoPlano` (o `ID Plano: S/P`), `cliente`, `descripcionPieza`, `fechaEntrega`, ruta de etapas con `nombreEtapa` y `horasReales` desde `comparativaPorEtapa`, y materiales con `tipo`, `descripcion`, `cantidad` y `unidad`. La vista NO DEBE (SHALL NOT) renderizar `montoVendido`, costos, costo unitario, total, cambio, valor hora, margen ni ningún importe, aunque el DTO del detalle los contenga (RN-EXPORT-04/06, HU-20B, contrato de C-15).

#### Scenario: Impresión de los datos operativos

- **WHEN** el usuario pulsa *Imprimir / guardar PDF* en el detalle de una OP con plano, etapas y materiales
- **THEN** se invoca `window.print()` y el área imprimible contiene número de OP, plano, cliente, descripción de pieza, fecha comprometida, las etapas con sus horas y los materiales con tipo, descripción, cantidad y unidad

#### Scenario: Plano ausente en la vista limpia

- **WHEN** el detalle tiene `codigoPlano: null` y se abre la vista de impresión
- **THEN** se muestra `ID Plano: S/P`, sin inventar un código ni duplicar prefijos

#### Scenario: Ausencia garantizada de importes

- **WHEN** el DTO del detalle contiene `montoVendido`, `costoMaterialesCotizado`, `costoMaterialesReal`, `margenReal`, costos unitarios y una tasa global no configurada, y se renderiza la vista de impresión
- **THEN** ninguno de esos valores ni sus etiquetas aparece en el área imprimible, y la vista no recibe esos campos en sus propiedades

#### Scenario: Área de impresión sin controles

- **WHEN** se inspecciona la vista con estilos de impresión
- **THEN** los botones y la navegación quedan fuera del área imprimible mediante estilos de un módulo CSS y `window.print()` se llama exactamente una vez por clic, sin impresiones automáticas

### Requirement: Errores operativos accionables y sin reintentos

Ante respuestas 404, 422, 500 o fallos de red, la feature de descarga DEBE (SHALL) mostrar un mensaje genérico y accionable en `role="alert"`. El mensaje para 500 con `error: 'plantilla_no_encontrada'` DEBE (SHALL) indicar que falta la plantilla oficial y sugerir contactar a administración; NO DEBE (SHALL NOT) reproducir literalmente el `message` del servidor, mencionar rutas ni la UNC, ni iniciar reintentos automáticos (Flujo 6, RN-EXPORT-02, spec `excel-plantilla-ausente`).

#### Scenario: Plantilla ausente

- **WHEN** el endpoint responde 500 con `{ error: 'plantilla_no_encontrada', message: <mensaje operativo> }`
- **THEN** la UI muestra un mensaje genérico que sugiere contactar a administración y volver a intentar más tarde, sin mostrar el `message` crudo ni rutas

#### Scenario: Error 500 genérico o de red

- **WHEN** el endpoint responde 500 sin código conocido o la petición falla por red
- **THEN** se muestra un mensaje genérico que sugiere intentar nuevamente en unos minutos y contactar a administración si persiste

#### Scenario: OP inexistente o variante inválida

- **WHEN** el endpoint responde 404 o 422
- **THEN** se muestra un mensaje accionable referido a la OP o a la solicitud, sin renderizar el cuerpo crudo ni ofrecer automáticamente otra variante

#### Scenario: Un solo intento por acción

- **WHEN** se produce cualquiera de esos errores y el usuario no vuelve a pulsar el botón
- **THEN** no se realizan peticiones adicionales ni bucles de reintento, y el estado de error se limpia recién en una nueva pulsación

### Requirement: Límite de dominio y presentación en el frontend

La feature de descarga DEBE (SHALL) seguir el patrón contenedor/presentacional, leer derivados y datos de la ruta de etapas desde el DTO sin recalcularlos, y NO DEBE (SHALL NOT) importar Fastify, Prisma ni `exceljs` ni usar `any` (R2, R9, RN-GLOBAL-02). Los estilos DEBE (SHALL) definirse en módulos CSS junto a los componentes, sin clases globales nuevas.

#### Scenario: Sin cálculo de negocio en React

- **WHEN** se inspecciona el código de `frontend/src/features/exportacion/` y las integraciones en tarjeta y detalle
- **THEN** no hay importaciones de funciones de cálculo del dominio, comparaciones de fechas u horas para derivar estados nuevos, ni sumas de horas en los componentes

#### Scenario: Aislamiento de adaptadores

- **WHEN** se inspeccionan las importaciones de la feature de descarga del frontend
- **THEN** no aparecen Fastify, Prisma, `exceljs`, `any` ni clases globales nuevas en `global.css`
