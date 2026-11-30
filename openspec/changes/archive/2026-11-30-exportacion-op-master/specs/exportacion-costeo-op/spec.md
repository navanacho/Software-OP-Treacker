## MODIFIED Requirements

### Requirement: Descarga y endpoint de la variante de costeo

El backend DEBE (SHALL) exponer `GET /api/ops/:id/export` con `variante=costeo` o `variante=op`, validar `params` y `querystring` con Zod, responder 200 con el `.xlsx` y fijar `Content-Disposition: COSTEO_[NroOP]_[Cliente].xlsx` para costeo u `OP_[NroOP]_[Cliente].xlsx` para la variante operativa, con el nombre saneado del cliente. La configuración de plantillas DEBE (SHALL) resolverse de forma LAZY dentro del handler, nunca al registrar la ruta. La respuesta NO DEBE (SHALL NOT) incluir rutas del servidor ni la UNC histórica (RN-EXPORT-01, Flujo 6, R5, C-14/C-15).

#### Scenario: Descarga correcta

- **WHEN** se solicita la variante `costeo` para una OP existente con la plantilla disponible
- **THEN** la respuesta es 200, el cuerpo es un `Buffer` de `.xlsx` y `Content-Disposition` usa el prefijo `COSTEO_` con el número de OP y el cliente saneados

#### Scenario: Descarga operativa en C-15

- **WHEN** se solicita `variante=op` para una OP existente con `A - OP-MASTER.xlsx` disponible
- **THEN** la respuesta es 200 y `Content-Disposition` usa el prefijo `OP_`, sin importes en el contenido escrito

#### Scenario: Variante inválida

- **WHEN** se solicita una variante distinta de `costeo` u `op`
- **THEN** la validación responde 422 y no se genera ningún archivo; la variante `op` ya no se considera inválida en C-15

#### Scenario: Sin autenticación

- **WHEN** se inspecciona la ruta y el esquema de la API
- **THEN** no hay middleware de auth, PIN ni RBAC y la ruta es accesible al único usuario del MVP (R5)

#### Scenario: Configuración lazy en el handler

- **WHEN** se registra la ruta sin `EXCEL_TEMPLATES_DIR` y no se efectúa ninguna petición
- **THEN** el registro no consulta la configuración; la factory se invoca solo dentro del handler al atender una descarga

## ADDED Requirements

### Requirement: Variante operativa del caso de uso `exportOp`

El caso de uso `exportOp(opId, { incluirMargenes })` DEBE (SHALL) usar `incluirMargenes: false` para construir el modelo operativo con el mismo `construirModeloPlanilla` del dominio, cargando la OP, cliente, etapas, horas y materiales mediante los puertos existentes. NO DEBE (SHALL NOT) calcular derivados propios, persistirlos ni inventar datos para campos sin fuente (RN-EXPORT-04/05/06, R3, DD-08).

#### Scenario: Variante operativa con datos cargados

- **WHEN** se invoca `exportOp` con `incluirMargenes: false` para una OP con etapas, horas y materiales reales
- **THEN** el modelo devuelto tiene `variante: 'operativa'`, sin `costos` ni `margenReal`, y todos sus derivados provienen de funciones puras de `packages/domain`

#### Scenario: OP inexistente en la variante operativa

- **WHEN** se invoca `exportOp` con `incluirMargenes: false` para un `opId` inexistente
- **THEN** devuelve `null` sin construir modelo ni leer `A - OP-MASTER.xlsx`, y el endpoint responde 404
