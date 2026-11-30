## MODIFIED Requirements

### Requirement: Contrato de plantilla ausente en el endpoint real de costeo

El endpoint `GET /api/ops/:id/export` con `variante=costeo` u `op` DEBE (SHALL) consumir el contrato existente `plantilla_no_encontrada`: cuando falte la plantilla correspondiente en `EXCEL_TEMPLATES_DIR` (`MASTER COSTEO NUEVO.xlsx` o `A - OP-MASTER.xlsx`), DEBE (SHALL) responder HTTP 500 con cuerpo `{ error: 'plantilla_no_encontrada', message: <mensaje operativo> }`, sin `Content-Disposition`, sin `Buffer` y sin archivo parcial. El mensaje DEBE (SHALL) nombrar la plantilla esperada según la variante sin revelar rutas absolutas ni la UNC histórica (Flujo 6, RN-EXPORT-02, R6, C-14/C-15).

#### Scenario: Plantilla de costeo ausente en producción

- **WHEN** se solicita la exportación de costeo y la plantilla no existe en el directorio configurado
- **THEN** la respuesta es 500 con `error: 'plantilla_no_encontrada'`, sin cabecera de descarga ni workbook improvisado

#### Scenario: Plantilla de OP-MASTER ausente en producción

- **WHEN** se solicita `variante=op` y `A - OP-MASTER.xlsx` no existe en el directorio configurado
- **THEN** la respuesta es 500 con `error: 'plantilla_no_encontrada'` y el mensaje nombra `A - OP-MASTER.xlsx`, sin `Content-Disposition` ni archivo parcial

#### Scenario: Mensaje sin rutas del servidor

- **WHEN** se lee el cuerpo del error 500 de cualquiera de las dos variantes
- **THEN** incluye el nombre de la plantilla esperada y no incluye `EXCEL_TEMPLATES_DIR`, `EXCEL_UNC_BASE` ni la ruta UNC histórica

#### Scenario: Variable UNC ausente

- **WHEN** `EXCEL_UNC_BASE` no está definida y la plantilla sí existe
- **THEN** la exportación se realiza igual y no se emite error de configuración por la UNC (DD-02)
