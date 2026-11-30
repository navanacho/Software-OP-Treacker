## 1. SAFETY NET y gobernanza de decisiones

- [x] 1.1 Registrar los SHA-256 de `Docs/FichasExcel/MASTER COSTEO NUEVO.xlsx` y `Docs/FichasExcel/A - OP-MASTER.xlsx` antes de cualquier escritura y fallar si difieren al final
- [x] 1.2 Crear un directorio temporal fuera del repo y copiar las plantillas para cada test; prohibir escritura directa en `Docs/FichasExcel/`
- [x] 1.3 Congelar el inventario de solo lectura de la hoja `1640` con las celdas maestras autorizadas `D7`, `D10`, `D11`, `O10`, `O7`, `D17:H26`, `Q17:Q26`, `C49:C64`, `D49:Q64`, y el área de impresión `'1640'!$A:$S`
- [x] 1.4 Verificar y documentar que `xl/externalLinks/externalLink1.xml` mide 577.125 bytes y que `printerSettings1.bin` mide 3.436 bytes
- [x] 1.5 [BLOQUEANTE Q1] Obtener confirmación del orquestador/usuario en nombre de Velco sobre el límite C-15/C-16 de impresión; no implementar UI hasta la respuesta
- [x] 1.6 [BLOQUEANTE Q2] Confirmar si la ruta de etapas se escribe solo en `MANO DE OBRA` o también en `FABRICACIÓN - uso máquinas`
- [x] 1.7 [BLOQUEANTE Q3] Confirmar el tratamiento de `NT N°`, `PO N°`, `N° REMITO:` y `N° FACTURA:` como completación manual
- [x] 1.8 [BLOQUEANTE Q4] Confirmar que el detalle técnico se limita a `D11` y que `B12:S12` queda intacto
- [x] 1.9 [BLOQUEANTE Q5] Confirmar el reparto de horas en `Q17:Q26` frente a columnas diarias `J:P`, `Realizó` y `Controló`
- [x] 1.10 [BLOQUEANTE Q6] Confirmar el error explícito ante desbordamiento de 16 materiales, 10 etapas de mano de obra o 17 filas de máquinas

## 2. Modelo semántico compartido

- [x] 2.1 RED: escribir tests puros que exijan `codigoPlano`, `descripcionPieza`, `fechaEntrega` y `rutaEtapas` en `ModeloPlanilla` para la variante operativa
- [x] 2.2 RED: escribir test que demuestre que `esModeloCompartido` hoy rechaza `codigo_plano`
- [x] 2.3 GREEN: ampliar `EntradaModeloPlanilla`, `VarianteOperativaModelo` y `esModeloCompartido` en `packages/domain/src/exportacion/modelo.ts`, sin importes
- [x] 2.4 TRIANGULATE: cubrir plano presente, `codigoPlano: null` y rechazo de `costos`/`margenReal` en variante operativa
- [x] 2.5 REFACTOR: eliminar duplicación en la derivación de `rutaEtapas`, reutilizando `comparativaPorEtapa` del dominio
- [x] 2.6 Verificar que `packages/domain/` compila y testea sin adaptadores `http`, `prisma` ni `excel` (R2)

## 3. Descriptor operativo, MAP y gate OOXML

- [x] 3.1 RED: escribir tests del descriptor `op` que fallen por las celdas declaradas aún no soportadas
- [x] 3.2 GREEN: ampliar el descriptor `op` en `backend/src/features/exportacion/excel/inventario.ts` con `D7`, `D10`, `D11`, `O10`, `O7`, `D17:H26`, `Q17:Q26`, `C49:C64`, `D49:Q64`
- [x] 3.3 RED: escribir test del MAP que exija `ID Plano: <codigoPlano>` / `ID Plano: S/P` en `O7`, con `t="inlineStr"` y `s="73"`
- [x] 3.4 GREEN: implementar el MAP en `backend/src/features/exportacion/excel/mapeo.ts` sin tocar `J7:N8` ni `sharedStrings.xml`
- [x] 3.5 TRIANGULATE: cubrir plano presente, plano `S/P`, desbordamiento de filas y conservación de columnas `U:X`
- [x] 3.6 RED: escribir tests de gate que inyecten mutaciones en `externalLink1.xml`, `printerSettings1.bin`, `_xlnm.Print_Area`, `J7:N8` y una celda no declarada
- [x] 3.7 GREEN: hacer fallar el gate antes de devolver `Buffer`, identificando la pieza o celda no autorizada
- [x] 3.8 TRIANGULATE y REFACTOR: verificar dos mutaciones distintas por pieza y conservar el diff por hash como única evidencia (DD-08/IN-08)
- [x] 3.9 Verificar que las dos fórmulas `[1]` de OP (`D10`, `D11`) quedan neutralizadas y que no aparece ninguna `[1]` nueva

## 4. Caso de uso y contrato HTTP

- [x] 4.1 RED: escribir test de esquema que exija `variante: z.enum(['costeo', 'op'])` y rechace cualquier otro valor con 422
- [x] 4.2 GREEN: actualizar `ConsultaExportacionSchema` en `backend/src/features/exportacion/http/esquemas.ts`
- [x] 4.3 RED: escribir test de `exportOp` con `incluirMargenes: false` que exija modelo operativo sin rentabilidad
- [x] 4.4 GREEN: extender el caso de uso para construir el modelo operativo con el mismo `construirModeloPlanilla`, sin derivados propios
- [x] 4.5 RED: escribir test que exija 500 tipado `plantilla_no_encontrada` cuando falta `A - OP-MASTER.xlsx`
- [x] 4.6 GREEN: derivar la traducción del error y el nombre de plantilla según la variante en `backend/src/features/exportacion/http/registrarRutas.ts`
- [x] 4.7 RED: escribir test que construya la app sin `EXCEL_TEMPLATES_DIR` y verifique que la configuración no se lee al registrar rutas
- [x] 4.8 GREEN: garantizar factory LAZY dentro del handler y nombre `OP_[NroOP]_[Cliente].xlsx` en `nombreDescarga.ts`, sin alterar `COSTEO_...`
- [x] 4.9 TRIANGULATE y REFACTOR: cubrir 200, 404, 422 y 500 sin `Content-Disposition` ni archivo parcial

## 5. Integración con PostgreSQL real

- [x] 5.1 Ejecutar el endpoint contra PostgreSQL 18.7 real en contenedor para una OP semilla, sin mocks (R10)
- [x] 5.2 Confirmar que el contenido descargado conserva cliente, OP, plano, etapas y materiales de la BD
- [x] 5.3 Confirmar que no hay middleware de auth, PIN ni RBAC en la ruta (R5)
- [x] 5.4 Confirmar que no se persiste ningún derivado nuevo (R3)

## 6. Impresión y límite con C-16

- [x] 6.1 Verificar que el archivo entregado conserve `_xlnm.Print_Area='1640'!$A:$S`, un único `.xlsx` y ninguna hoja resumen ni ZIP
- [x] 6.2 Documentar el contrato de la vista limpia con `window.print()` sin importes, para ejecutarlo en C-16
- [x] 6.3 Confirmar que este change no agrega componentes React, botones ni estilos `@media print`

## 7. Compuerta manual y cierre

- [x] 7.1 Generar el `.xlsx` desde una OP real y abrirlo en Excel/PDF sin cuadros de reparación
- [x] 7.2 Cotejar visualmente orden, cliente, plano, etapas, materiales y ausencia de importes
- [x] 7.3 Completar la checklist propia de C-15 con fecha, versión de Excel y responsable; firmar como Velco
- [x] 7.4 Escribir `verify-report.md` con veredicto PASS o CRITICAL; sin firma, marcar CRITICAL
- [x] 7.5 Ejecutar `openspec validate exportacion-op-master --strict` y `openspec validate --specs --strict`, revisar `openspec status --change exportacion-op-master` y `git status --short`, sin archivar el change
