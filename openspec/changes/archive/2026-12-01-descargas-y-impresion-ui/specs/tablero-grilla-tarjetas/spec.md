## ADDED Requirements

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
