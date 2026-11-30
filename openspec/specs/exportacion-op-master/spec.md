# exportacion-op-master Specification

## Purpose
TBD - created by archiving change exportacion-op-master. Update Purpose after archive.
## Requirements
### Requirement: Modelo operativo sin rentabilidad comercial

El sistema DEBE (SHALL) construir la variante `operativa` exclusivamente mediante `construirModeloPlanilla` con `incluirMargenes: false`, conservando cliente, número de OP, plano, descripción de pieza, fecha comprometida, ruta de etapas, materiales y horas. La variante operativa NO DEBE (SHALL NOT) contener `costos`, `margenReal`, valor hora, importes ni ningún dato de rentabilidad comercial (RN-EXPORT-04/06, DD-08, HU-20B).

#### Scenario: Variante operativa sin importes

- **WHEN** se construye el modelo con `incluirMargenes: false`
- **THEN** el resultado tiene `variante: 'operativa'` y no contiene `costos`, `margenReal`, `montoVendido` ni importes de materiales

#### Scenario: Datos operativos presentes

- **WHEN** se construye la variante operativa para una OP con plano, etapas y materiales
- **THEN** el modelo contiene `codigoPlano`, `descripcionPieza`, `fechaEntrega`, `rutaEtapas` y materiales con `tipo`, `descripcion`, `cantidad` y `unidad`

### Requirement: MAP operativo de entidades a celdas de `A - OP-MASTER.xlsx`

`backend/src/features/exportacion/excel/` DEBE (SHALL) exponer un MAP puro que traduzca las claves del modelo operativo a celdas declaradas de la hoja `1640` (`xl/worksheets/sheet1.xml`): `D7` para `numeroOp`, `D10` para `cliente`, `D11` para `descripcionPieza`, `O10` para `fechaEntrega`, `O7` para el plano, `D17:H26` y `Q17:Q26` para la ruta de etapas y sus horas, `C49:C64` y `D49:Q64` para cantidad y descripción de materiales. El MAP NO DEBE (SHALL NOT) escribir en `J7:N8`, `B12:S12`, `D30:G46`, `R49:S64`, `U49:X65`, `D69` ni `D70`, que permanecen intactos por falta de fuente semántica o por prohibición de importes (RN-EXPORT-04/08, DD-11, Q2–Q5). Ante más materiales o etapas que las filas disponibles, DEBE (SHALL) fallar con un error explícito antes de escribir, sin insertar filas ni truncar (Q6).

#### Scenario: MAP completo de bloques operativos

- **WHEN** se aplica el MAP a una OP con etapas y materiales de `MP`, `INSUMOS` y `TERCERIZADOS`
- **THEN** se escriben orden, cliente, descripción, fecha comprometida, plano, ruta de etapas y materiales solo en las celdas declaradas, con un material por fila y sin inserciones estructurales

#### Scenario: Salida sin importes

- **WHEN** se inspecciona el resultado del MAP operativo
- **THEN** no hay valores nuevos en `U49:X65`, `W47`, `X47` ni en ninguna columna de rentabilidad, y no aparece `margen`, `costoUnitario` ni `montoVendido`

#### Scenario: Campos sin fuente permanecen intactos

- **WHEN** el modelo no contiene NT N°, PO N°, remito, factura ni fechas diarias de imputación
- **THEN** `R49:S64`, `D69`, `D70`, las columnas `J:P` y las casillas `Realizó`/`Controló` conservan el valor original de la plantilla

#### Scenario: Desbordamiento de filas

- **WHEN** una OP supera las 16 filas de materiales, las 10 de mano de obra o las 17 de fabricación
- **THEN** la operación falla antes de devolver un `Buffer`, sin modificar la plantilla ni perder silenciosamente datos

#### Scenario: Sin literales de celda en el dominio

- **WHEN** se inspecciona `packages/domain/src/exportacion/`
- **THEN** no aparecen `O7`, `O7:R8`, `J7:N8` ni otras referencias de celda, y el MAP permanece en el adaptador (R2)

### Requirement: Escritura del ID de plano en la celda maestra `O7`

El adaptador DEBE (SHALL) escribir en `O7` de la hoja `1640` el texto exacto `ID Plano: <codigoPlano>` cuando el valor normalizado no es `null`, o `ID Plano: S/P` cuando lo es, usando `t="inlineStr"`, conservando `s="73"` y el merge `O7:R8`. NO DEBE (SHALL NOT) modificar `J7:N8` (`PC N°: `), `sharedStrings.xml`, agregar el prefijo `PL-` ni normalizar el valor en la capa de Excel (DD-11, RN-EXPORT-08, spec `excel-plano-rango-confirmado`).

#### Scenario: OP con ID de plano

- **WHEN** `codigoPlano` es `PL-2026-045`
- **THEN** `O7` contiene exactamente `ID Plano: PL-2026-045` con `t="inlineStr"` y conserva `s="73"` y el merge `O7:R8`

#### Scenario: OP sin ID de plano

- **WHEN** `codigoPlano` es `null`
- **THEN** `O7` contiene exactamente `ID Plano: S/P`, sin duplicar prefijos

#### Scenario: Rango alternativo intacto

- **WHEN** se inspecciona la salida operativa
- **THEN** `J7:N8` sigue conteniendo `PC N°: ` y `sharedStrings.xml` conserva su hash original

### Requirement: Descarga y endpoint de la variante operativa

El backend DEBE (SHALL) servir `GET /api/ops/:id/export?variante=op`, validar `params` y `querystring` con Zod, responder 200 con el `.xlsx` generado desde `A - OP-MASTER.xlsx` y fijar `Content-Disposition: OP_[NroOP]_[Cliente].xlsx` con el cliente saneado. La configuración de plantillas DEBE (SHALL) leerse de forma LAZY dentro del handler mediante factory, nunca al registrar rutas. La respuesta NO DEBE (SHALL NOT) incluir rutas del servidor, la UNC histórica ni middleware de autenticación (RN-EXPORT-01, Flujo 6, R5).

#### Scenario: Descarga operativa correcta

- **WHEN** se solicita `variante=op` para una OP existente con la plantilla disponible
- **THEN** la respuesta es 200, el cuerpo es un `Buffer` de `.xlsx` y `Content-Disposition` usa el prefijo `OP_` con el número de OP y el cliente saneados

#### Scenario: OP inexistente y variante inválida

- **WHEN** se solicita `variante=op` para un `id` inexistente o se envía una variante distinta de `costeo`/`op`
- **THEN** el sistema responde 404 en el primer caso y 422 en el segundo, sin generar archivos

#### Scenario: Configuración lazy

- **WHEN** se construye la aplicación sin `EXCEL_TEMPLATES_DIR` y no se solicita ninguna exportación
- **THEN** el registro de rutas no falla; la ausencia de configuración solo se traduce al responder la petición

### Requirement: Vista de impresión limpia sin importes

C-15 DEBE (SHALL) entregar un artefacto imprimible: un único archivo por OP, sin hoja resumen, con `_xlnm.Print_Area='1640'!$A:$S`, sin importes y con estilos, merges, encabezados y bloques preservados. DEBE (SHALL) definir el contrato de una vista de navegador que invoque `window.print()` sin montos. La implementación de esa vista, sus estilos de impresión, el botón de impresión y los botones de descarga NO DEBE (SHALL NOT) incluirse en C-15 y queda reservada a C-16, sujeto a Q1.

#### Scenario: Artefacto imprimible

- **WHEN** se inspecciona la salida operativa generada
- **THEN** el área de impresión es `'1640'!$A:$S`, no hay hoja resumen ni ZIP y no aparecen importes en el contenido escrito

#### Scenario: Contrato de impresión sin montos

- **WHEN** se especifica la vista limpia para HU-20B
- **THEN** el contrato exige `window.print()` sobre contenido sin márgenes, costos ni importes

#### Scenario: Límite con C-16

- **WHEN** se inspecciona el alcance de este change
- **THEN** no hay componentes React, botones de descarga ni estilos `@media print` implementados aquí

