## Context

C-13 archivó el spike con ADR y checklist firmada por Velco el 2026-11-26 (GATE 11) y C-14 archivó la variante de costeo el 2026-11-27. Existen el caso de uso `exportOp`, el modelo puro `construirModeloPlanilla`, el patcher OOXML, el comparador por hash y la ruta `GET /api/ops/:id/export?variante=costeo`. Falta la variante operativa: HU-20B, RN-EXPORT-04/06/08 y DD-11 exigen `A - OP-MASTER.xlsx` con un archivo por OP, sin rentabilidad y con `ID Plano` en `O7`.

Inspección de solo lectura del OOXML real de `Docs/FichasExcel/A - OP-MASTER.xlsx` (SHA-256 `4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A`): única hoja `1640` → `xl/worksheets/sheet1.xml`, 217 celdas con valor, 41 entradas en `sharedStrings.xml`, `externalLink1.xml` de 577.125 bytes con Target `/COMERCIAL/FG48%20-%20FACTURACION%20REGISTRO.xlsx`, `printerSettings1.bin` de 3.436 bytes, logo y `_xlnm.Print_Area='1640'!$A:$S`. Solo dos fórmulas `[1]` viven en esta plantilla (`D10` y `D11`), a diferencia de las doce de costeo. `O7` está vacía con `s="73"` dentro del merge `O7:R8`; `J7:N8` dice `PC N°: ` y no se toca. El descriptor `op` de C-13/C-14 ya declara `D10`, `D11` y `O7` con su `rangoPlano`.

Restricciones vigentes: R1 TDD estricto, R2 dominio sin frameworks ni adaptadores, R3 sin derivados persistidos, R4 solo TypeScript, R5 sin auth, R6 plantilla oficial con `incluirMargenes`, R8 OpenSpec solo por CLI, R9 sin `any`, R10 PostgreSQL real en integración. Gobernanza **MEDIO**: las decisiones ambiguas se documentan y se elevan al orquestador, no se resuelven en silencio.

## Goals / Non-Goals

**Goals:**

- Obtener `A - OP-MASTER.xlsx` rellenado desde un único modelo semántico compartido, sin importes ni márgenes.
- Congelar un MAP real y verificable de celdas/rangos de la hoja `1640`, con fuente semántica declarada para cada destino y sin inventar datos que la plantilla o el dominio no contienen.
- Servir la descarga por `GET /api/ops/:id/export?variante=op` reutilizando el contrato HTTP y el error operativo de C-14, sin regresión de configuración LAZY.
- Garantizar la impresión limpia del archivo (área `'1640'!$A:$S`, ausencia de importes, merges y estilos intactos) y dejar definido el contrato de `window.print()` para la UI.
- Probar con TDD estricto, gate por hash y compuerta manual en Excel/PDF firmada por Velco.

**Non-Goals:**

- Implementar botones de descarga, vistas React ni estilos de impresión en el navegador: pertenecen a C-16, sujeto a Q1.
- Escribir costos, `IMPORTE UNITARIO $`, `TOTAL`, `CAMBIO` ni cualquier columna de rentabilidad en la salida operativa (RN-EXPORT-04/06).
- Generar workbook desde cero, ZIP u hoja resumen (R6, DD-08, IN-09), ni usar `exceljs` como escritor (DD-02).
- Inventar NT N°, PO N°, REMITO, FACTURA, fechas por día, firmas de control ni un catálogo de máquinas donde no hay fuente de datos.
- Modificar `CHANGES.md`, `AGENTS.md`, `CLAUDE.md`, `Docs/`, knowledge base, plantillas oficiales ni código de aplicación en este propose.
- Crear `DD-NN`, auth/PIN/RBAC, migraciones de esquema ni derivados persistidos.

## Decisions

- **D1 — Un solo modelo semántico, ampliado con datos operativos.** `EntradaModeloPlanilla` y `VarianteOperativaModelo` incorporan `codigoPlano: string | null`, `descripcionPieza: string`, `fechaEntrega: string` y `rutaEtapas` derivada de la `comparativa` ya calculada por `comparativaPorEtapa`. El caso de uso `exportOp` obtiene esos valores de la OP y los pasa al mismo `construirModeloPlanilla`; el adaptador solo traduce claves semánticas. El guardián `esModeloCompartido` y su test se amplían: hoy rechaza explícitamente `codigo_plano`, por lo que debe pasar a aceptarlo como dato operativo y a seguir rechazando `costos`, `margenReal` e importes en la variante `operativa`. *Alternativas:* leer el DTO directamente en el adaptador (rompe R2 y el spec `modelo-planilla-compartido`); crear un segundo constructor operativo (rompe DD-08 y duplica reglas); persistir los datos derivados (rompe R3). La ruta de etapas se deriva, nunca se calcula de nuevo en el adaptador.
- **D2 — MAP real y gobernado de la hoja `1640`.** El descriptor `op` se amplía solo con celdas existentes de `xl/worksheets/sheet1.xml`, escritas en la celda maestra de cada merge. Inventario verificado y destino semántico:

  | Celda/rango (hoja `1640`) | Evidencia en la plantilla | Clave semántica / tratamiento |
  |---|---|---|
  | `D7:G8` | Merge con valor de muestra `1871`, etiqueta `OP N°:` en `B7:C8` | `numeroOp` |
  | `D10:I10` | `=VLOOKUP(D7,'[1]FACTURACION REGISTRO'!…)` con caché `VELCO SRL`; etiqueta `Cliente:` en `B10:C10` | `cliente`, neutralizando `[1]` con valor de BD |
  | `D11:S11` | `=VLOOKUP(D7,'[1]FACTURACION REGISTRO'!…)` con caché de pieza; etiqueta `Descripción:` en `B11:C11` | `descripcionPieza`, neutralizando `[1]` con valor de BD |
  | `O10:R10` | Merge vacío con `s="77"`; etiqueta `Fecha comprometida:` en `J10:N10` | `fechaEntrega` |
  | `O7:R8` | Merge vacío con `s="73"`; `J7:N8` = `PC N°: ` | `ID Plano: <codigoPlano>` o `ID Plano: S/P`, `inlineStr`, sin tocar `sharedStrings.xml` ni `J7:N8` |
  | `B12:S12` | Merge vacío, sin etiqueta | Sin fuente confirmada; queda intacto (Q4) |
  | `D17:H26`, `Q17:Q26` | Bloque `MANO DE OBRA`; `D15:H16` = `OPERACIÓN`, `Q15:Q16` = `TOTAL h`, `S14` = `SUM(Q17:Q26)` | `rutaEtapas[i].nombreEtapa` y `rutaEtapas[i].horasReales` / `horasVendidas` en `Q`, según Q5 |
  | `D30:G46`, `Q30:Q46` | Bloque `FABRICACIÓN - uso máquinas`; `D28:G29` = `PLANO/DESCRIPCIÓN`, `S27` = `SUM(Q30:Q46)` | Sin fuente diferenciada en el modelo; queda intacto salvo confirmación (Q2) |
  | `C49:C64`, `D49:Q64` | `C48` = `CANTIDAD`, `D48:Q48` = `DESCRIPCIÓN`, 16 filas de datos | `materiales[i].cantidad` y descripción con prefijo `[MP]`/`[INSUMOS]`/`[TERCERIZADOS]` igual que C-14 |
  | `R49:S64` | `R48` = `NT N°`, `S48` = `PO N°`, celdas vacías | Sin fuente en el modelo; quedan intactas (Q3) |
  | `U49:X64`, `W47`, `X47`, `B65` | `IMPORTE UNITARIO $`, `TOTAL`, `CAMBIO`, `TOTAL OP`, fila de total | Intactas: ningún importe en la variante operativa (RN-EXPORT-04) |
  | `D69`, `D70` | `C69` = `N° REMITO:`, `C70` = `N° FACTURA:`; ambas vacías | Sin fuente en el modelo; quedan intactas (Q3) |

  Toda celda no declarada conserva su valor y estilo; el gate por hash falla ante cualquier diff no autorizado, salvo la pieza derivada `xl/calcChain.xml` sincronizada según D3, incluida una celda del rango `T` (que no existe en la plantilla). *Alternativas:* escribir por clave sin inventario (rompe el gate de C-13); rellenar NT/PO/remito/factura con valores inventados (falsifica datos); insertar filas o cambiar merges (rompe la plantilla oficial).
- **D3 — Neutralización de `[1]` y conservación del enlace.** En OP hay dos fórmulas externas, `D10` y `D11`; se reemplaza el par `<f>…</f><v>…</v>` por `<v>` con el valor de BD. La neutralización también deja sin `<f>` a `Q17`/`Q18` y exige sincronizar `xl/calcChain.xml`: se podan las referencias a celdas sin `<f>` y los miembros huérfanos del grupo `t="shared" si="0"` en `Q19:Q26` se convierten en celdas estáticas, de modo que todo `<f t="shared" si="n">` conservado tenga un maestro con `ref`. El texto de `D7`, `D10`, `D11` y `O10` se emite como `inlineStr`, sin tocar `sharedStrings.xml`. El resultado verificado es 52 fórmulas = 52 entradas de `calcChain`; el artefacto difiere de la plantilla solo en `xl/worksheets/sheet1.xml` y `xl/calcChain.xml`, y las otras 16 piezas siguen byte-idénticas, incluidos `externalLink1.xml`, `printerSettings1.bin`, los merges, los estilos y `_xlnm.Print_Area='1640'!$A:$S`. `externalLinks/*` se conserva byte-a-byte como metadata histórica, sin uso en runtime, y no se introduce ninguna `[1]` nueva. La cifra de doce fórmulas pertenece a costeo y no se traslada a la variante operativa. *Alternativas descartadas:* eliminar el enlace (pierde metadata); guardar con `exceljs` (evidencia de pérdida de piezas en C-13); borrar `calcChain.xml` junto con su `rId6`, el `Override` correspondiente y `fullCalcOnLoad` (toca piezas protegidas del paquete y fuerza el recálculo completo en lugar de podar solo las referencias huérfanas).
- **D4 — Contrato HTTP sobre la ruta existente.** `ConsultaExportacionSchema` pasa a aceptar `z.enum(['costeo', 'op'])`; el handler valida `params` y `query` con Zod, llama a `exportOp` con `incluirMargenes: false` para `op`, genera el buffer con la plantilla OP y fija `Content-Disposition: OP_[NroOP]_[Cliente].xlsx` con el saneamiento ya existente en `nombreDescarga.ts`. 404 para OP inexistente, 422 para variante inválida y 500 `{ error: 'plantilla_no_encontrada', message: ... }` sin `Content-Disposition` ni archivo parcial. La traducción del error de configuración distingue la variante para nombrar la plantilla correcta. La configuración se lee LAZY dentro del handler mediante `crearPuerto`, tal como quedó corregido en C-14; nunca se invoca al registrar rutas. *Alternativas:* nueva ruta `/api/ops/:id/export-op` (fragmenta el contrato); configuración eager (regresión ya corregida); 404 por plantilla ausente (describe mal un fallo operativo).
- **D5 — Impresión y límite C-15/C-16 (Q1).** C-15 entrega el artefacto imprimible: hoja única sin importes, merges/estilos/encabezados preservados y `_xlnm.Print_Area='1640'!$A:$S` verificado; define el contrato de una vista limpia que invoca `window.print()` sin montos. La implementación de esa vista, sus `@media print`, el botón en el detalle y los dos botones de descarga quedan para C-16. Esta lectura evita duplicar UI entre changes y respeta que hoy no existe superficie de exportación en `frontend/src`. *Alternativas:* implementar `window.print()` en C-15 (adelanta el alcance de C-16 y añade UI sin diseño de botones); omitir el contrato de impresión (deja HU-20B sin criterio verificable). Pendiente de confirmación: Q1.
- **D6 — Decimales y ausencia de importes.** La regla RN-MARGEN-05 (escala 2 con `HALF_UP` en la frontera de exportación sobre `Decimal`/`bigint`) sigue aplicando a la variante de costeo. La variante operativa no expone importes, por lo que no hay redondeo de dinero en la salida `op`: solo `cantidad` conserva hasta cuatro decimales con `formatearCantidad`, y se prohíben `number`, `parseFloat`, `toNumber`, `Math.round` y `toFixed` (R9). *Alternativas:* redondear en el dominio (rompe RN-MARGEN-05); copiar la lógica de importes al adaptador de OP (violaría RN-EXPORT-04).
- **D7 — Compuerta manual propia de C-15.** El gate automático (hashes, diff controlado, inventario `[1]` de OP 2 → 0, `O7`/`J7:N8`, área de impresión, contrato 500 y validación OpenSpec) es necesario pero insuficiente. La salida generada desde una OP real debe abrirse en Excel/PDF y verificarse con cotejo de orden, plano, etapas, materiales y ausencia de importes, con fecha, versión de Excel y responsable. Sin firma del usuario en nombre de Velco, el veredicto es CRITICAL. Esta compuerta no reabre la checklist de C-13 ni la de C-14. *Alternativas:* aceptar solo tests (no prueba renderizado); inventar una OP histórica de Velco (falsificaría evidencia).
- **D8 — TDD estricto y SAFETY NET.** Antes de escribir, se registran los SHA-256 de las dos plantillas y se falla si cambian; cada test usa copias temporales. Ciclo RED → GREEN → TRIANGULATE (mínimo dos casos por regla) → REFACTOR con Vitest. Los tests de dominio y del MAP son puros; la integración HTTP usa PostgreSQL 18.7 real en contenedor, sin mocks (R10). Se inyectan mutaciones en `externalLink1.xml`, `printerSettings1.bin`, `_xlnm.Print_Area`, `O7`, `J7:N8` y en una celda no declarada para demostrar que el gate falla.
- **D9 — Gobernanza MEDIO sin decisiones inventadas.** Las preguntas Q1–Q6 se registran con recomendación y se elevan al orquestador; no se crea DD-14 ni se editan documentos canónicos. El `apply` puede avanzar con el andamiaje y las tareas no controvertidas, pero las tareas marcadas como BLOQUEANTE no se ejecutan sin confirmación.

### Contrato de vista limpia para C-16 (tarea 6.2)

C-15 NO implementa la vista limpia: no crea componentes React, botones ni reglas de impresión CSS. Según Q1, entrega el `.xlsx` imprimible y deja este contrato para que C-16 monte la vista e invoque `window.print()` sobre los mismos datos semánticos de `exportOp` con `incluirMargenes: false`.

La vista limpia de C-16 debe mostrar únicamente:

- `numeroOp`, `cliente`, `descripcionPieza`, `codigoPlano` (o `ID Plano: S/P` cuando sea `null`) y `fechaEntrega` (celdas maestras `D7`, `D10`, `D11`, `O7`, `O10` de la hoja `1640`).
- La ruta de etapas de `comparativa`: `nombreEtapa` y `horasReales` por etapa (`D17:H26` y `Q17:Q26`).
- Los materiales con `cantidad` y descripción prefijada `[MP]`, `[INSUMOS]` o `[TERCERIZADOS]` (`C49:Q64`), en el mismo orden del modelo.

La vista limpia NO debe mostrar:

- Ningún importe, costo unitario, total, cambio, valor hora, monto vendido ni margen (`U49:X64`, `W47`, `X47`, `B65` y cualquier campo de la variante `costeo`).
- `NT N°`, `PO N°`, `N° REMITO:`, `N° FACTURA:` (`R49:S64`, `D69`, `D70`), columnas diarias `J:P`, `Realizó`, `Controló`, el bloque `FABRICACIÓN - uso máquinas` (`D30:G46`) ni `B12:S12`, por falta de fuente confirmada (Q2–Q5).
- Botones, formularios, controles editables, firmas ni fechas inventadas dentro del área impresa.

La impresión debe conservar el área `_xlnm.Print_Area='1640'!$A:$S`, una sola hoja `1640` y la ausencia de hoja resumen o ZIP incrustado; C-15 verifica ese contrato en el archivo y C-16 lo respeta en la vista.

## Risks / Trade-offs

- **[El MAP toca una celda fuera del inventario] →** descriptor congelado en solo lectura, diff controlado por hash y fallo antes de devolver `Buffer`; TRIANGULATE con celdas inyectadas.
- **[La plantilla real cambia de hash] →** SAFETY NET con SHA-256 antes y después; `Docs/FichasExcel/` es solo lectura y cualquier cambio falla el gate.
- **[El modelo operativo gana importes por reutilización del constructor] →** test de contrato compartido que rechaza `costos`, `margenReal` y claves de dinero en `variante: 'operativa'`.
- **[El guardián `esModeloCompartido` sigue rechazando `codigo_plano`] →** actualizarlo en la misma tranche del modelo, con casos para plano presente y `null`, sin scripts nuevos.
- **[Se inventan NT/PO/remito/factura o fechas por día] →** columnas y celdas sin fuente quedan intactas y se elevan como Q2–Q5; nunca se rellenan por inferencia.
- **[Más etapas o materiales que filas disponibles] →** 10 filas de mano de obra, 17 de máquinas y 16 de materiales; ante desbordamiento se falla con error explícito en lugar de truncar silenciosamente (Q2 y Q6).
- **[Regresión de configuración eager al registrar rutas] →** test que construye la app sin `EXCEL_TEMPLATES_DIR` y comprueba que la falla aparece solo al solicitar la descarga, con 500 tipado.
- **[La impresión incluye importes por fórmulas heredadas] →** `U49:X65` permanece intacta pero sin valores nuevos; compuerta manual verifica visualmente la ausencia de montos y el área de impresión.
- **[Falsos positivos semánticos como en C-13] →** comparación por hash de todas las piezas; el inventario de celdas es complemento, nunca sustituto.
- **[Neutralización con entradas huérfanas en `calcChain` o grupo `shared` sin maestro] →** poda de `calcChain` y conversión de los miembros huérfanos a celdas estáticas; el gate exige una entrada por fórmula y solo dos piezas modificadas, sin borrar el enlace ni forzar recálculo.
- **[Sin auth en MVP con datos operativos] →** limitación aceptada por R5; roles y visibilidad de montos quedan para Fase 2.

## Migration Plan

Sin migración de esquema ni datos. Secuencia sugerida para el `apply`, en tranchas: (1) SAFETY NET de hashes, inventario de solo lectura y confirmación de Q1–Q6; (2) RED/GREEN/TRIANGULATE del modelo operativo ampliado y del contrato compartido; (3) RED/GREEN/TRIANGULATE del descriptor `op`, del MAP y del gate OOXML; (4) RED/GREEN/TRIANGULATE del caso de uso, endpoint, error 500 y nombre de descarga; (5) integración con PostgreSQL real y generación de una OP de prueba; (6) compuerta manual firmada, `verify-report.md` y validación estricta, sin archive. Rollback: descartar copias temporales, conservar la plantilla oficial y marcar CRITICAL si falta evidencia o firma.

## Open Questions

Las siguientes decisiones son de gobernanza **MEDIO** y NO se resuelven en silencio durante el `apply`. La recomendación es la propuesta de diseño; Requires confirmation indica quién debe confirmarla antes de ejecutar las tareas bloqueantes.

| ID | Pregunta | Recomendación de diseño | Confirmación requerida antes de |
|---|---|---|---|
| Q1 | ¿C-15 incluye una vista mínima de impresión en el navegador o solo entrega el artefacto imprimible y el contrato, dejando UI y botones para C-16? | C-15 garantiza el `.xlsx` sin importes, conserva el área de impresión y define el contrato `window.print()`; C-16 implementa la vista con `@media print`, el botón y los dos enlaces de descarga | Tareas de impresión; confirmación del orquestador/usuario en nombre de Velco |
| Q2 | ¿La ruta de etapas se escribe solo en el bloque `MANO DE OBRA` (`D17:H26`) o también en `FABRICACIÓN - uso máquinas` (`D30:G46`), que no tiene fuente diferenciada? | Escribir solo `MANO DE OBRA` desde `comparativa`; dejar el bloque de máquinas intacto y documentarlo como completado manualmente | Congelación del inventario y tareas del MAP de etapas |
| Q3 | ¿Qué fuente alimenta `NT N°`, `PO N°` (columnas `R`/`S`) y los globales `N° REMITO:` / `N° FACTURA:` (`D69`/`D70`)? | No existe fuente en `ModeloPlanilla` ni en el `DetalleOpDTO`; dejar esas celdas intactas para completación manual y no fabricar datos | Tareas de mapeo de materiales y pie |
| Q4 | ¿El "detalle técnico de la pieza" se limita a `D11` o debe usarse el merge vacío `B12:S12` / `observaciones`? | Escribir solo `D11` desde `descripcionPieza`; `B12:S12` queda intacto porque `observaciones` no viaja en el modelo compartido | Congelación del inventario |
| Q5 | ¿Cómo se reparten `horasVendidas` y `horasReales` en `Q17:Q26` y en las columnas diarias `J:P`, `Realizó` y `Controló`? | `Q` recibe los totales por etapa de `comparativa`; las columnas diarias y `R`/`S` quedan intactas por falta de fechas de imputación y firmas en el modelo | Tareas del MAP de horas |
| Q6 | ¿Qué hacer cuando una OP supera las 16 filas de materiales (`49`–`64`), las 10 de mano de obra o las 17 de máquinas? | Fallar con error operativo explícito antes de escribir, sin insertar filas ni truncar; documentar el límite en la salida | Tareas del MAP y de la compuerta manual |

### Confirmaciones recibidas (2026-11-27)

El usuario confirmó en nombre de Velco las seis decisiones abiertas; las recomendaciones y tabla anteriores se conservan sin cambios y no se crea ningún `DD-NN`:

- **Q1:** C-15 entrega el `.xlsx` imprimible y el contrato `window.print()`; la vista React, `@media print` y los botones quedan para C-16.
- **Q2:** la ruta de etapas se escribe solo en `MANO DE OBRA` (`D17:H26`), desde `comparativa`; `FABRICACIÓN - uso máquinas` (`D30:G46`) queda intacta.
- **Q3:** `NT N°`, `PO N°` (`R49:S64`), `N° REMITO:` (`D69`) y `N° FACTURA:` (`D70`) no tienen fuente: quedan intactas para completación manual; nunca se inventan.
- **Q4:** el detalle técnico se limita a `D11`; `B12:S12` queda intacto.
- **Q5:** `horasVendidas`/`horasReales` por etapa van en `Q17:Q26` desde `comparativa`; columnas diarias `J:P`, `Realizó` y `Controló` quedan intactas.
- **Q6:** ante desbordamiento de 16 materiales, 10 etapas de mano de obra o 17 filas de máquinas, se falla con error explícito antes de escribir; nunca se insertan filas ni se trunca silenciosamente.
