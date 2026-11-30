## ADDED Requirements

### Requirement: Datos operativos semánticos en el modelo compartido

`packages/domain/src/exportacion/` DEBE (SHALL) transportar, en el mismo `ModeloPlanilla` y sin segundo constructor, los campos semánticos `codigoPlano: string | null`, `descripcionPieza: string`, `fechaEntrega: string` y `rutaEtapas`, derivada esta última de la `comparativa` ya calculada por el dominio. `esModeloCompartido` DEBE (SHALL) aceptar `codigoPlano` como dato operativo y NO DEBE (SHALL NOT) aceptar `costos`, `margenReal` ni importes cuando `variante: 'operativa'`. El modelo NO DEBE (SHALL NOT) contener direcciones de celda, `Buffer`, rutas ni importaciones de `exceljs`, Fastify, Prisma o React (R2, R3, DD-08, DD-11, RN-EXPORT-04/08).

#### Scenario: Campos operativos en la variante operativa

- **WHEN** se construye el modelo con `incluirMargenes: false` desde una OP con plano y etapas
- **THEN** el resultado conserva `codigoPlano`, `descripcionPieza`, `fechaEntrega` y `rutaEtapas`, y no contiene datos de rentabilidad

#### Scenario: Guardián del contrato compartido

- **WHEN** se valida un modelo operativo con `codigoPlano: null` y otro con `codigoPlano: 'PL-2026-045'`
- **THEN** ambos pasan `esModeloCompartido`, y un modelo con `costos` o `margenReal` es rechazado

#### Scenario: Ruta de etapas derivada

- **WHEN** se construye `rutaEtapas`
- **THEN** cada fila proviene de la `comparativa` del dominio, sin recalcular horas en el adaptador ni persistir agregados

#### Scenario: Modelo sin referencias de celda

- **WHEN** se inspecciona el paquete `packages/domain/src/exportacion/`
- **THEN** no aparecen `O7`, `O7:R8`, `J7:N8` ni otras direcciones de celda, y la compilación aislada del dominio sigue funcionando sin adaptadores
