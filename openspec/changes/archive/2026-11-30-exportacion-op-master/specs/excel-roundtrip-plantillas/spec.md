## ADDED Requirements

### Requirement: Inventario operativo gobernado de `A - OP-MASTER.xlsx`

Antes de parchear, `backend/src/features/exportacion/excel/` DEBE (SHALL) congelar un inventario de solo lectura de la hoja `1640` de `Docs/FichasExcel/A - OP-MASTER.xlsx` (SHA-256 `4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A`) con las celdas maestras autorizadas `D7`, `D10`, `D11`, `O10`, `O7`, `D17:H26`, `Q17:Q26`, `C49:C64` y `D49:Q64`. El inventario DEBE (SHALL) registrar que `D10`/`D11` son las dos únicas fórmulas externas `[1]` de esta plantilla y que las doce fórmulas `[1]` pertenecen a costeo. `xl/calcChain.xml` DEBE (SHALL) ser la única pieza derivada autorizada, sincronizada con las fórmulas resultantes. La operación DEBE (SHALL) fallar si difiere cualquier pieza no autorizada (incluidas `xl/externalLinks/externalLink1.xml` de 577.125 bytes, `xl/printerSettings/printerSettings1.bin`, `sharedStrings.xml`, los merges, los estilos y `_xlnm.Print_Area='1640'!$A:$S`). NO DEBE (SHALL NOT) introducir importes en `U49:X65` ni inventar datos en `R49:S64`, `D69:D70`, `J7:N8`, `B12:S12` ni `D30:G46` (R6, DD-08/DD-11, RN-EXPORT-04/08, C-13/C-14).

#### Scenario: Inventario congelado antes del parche

- **WHEN** se prepara la generación de la variante operativa
- **THEN** el inventario declara solo las celdas maestras autorizadas de la hoja `1640` y falla si el SHA-256 de la plantilla difiere del congelado

#### Scenario: Conservación de piezas OOXML

- **WHEN** se compara la salida con la plantilla original pieza por pieza mediante hash
- **THEN** `externalLink1.xml`, `printerSettings1.bin`, `sharedStrings.xml`, los merges, los estilos y `_xlnm.Print_Area='1640'!$A:$S` son idénticos, y solo cambian las celdas autorizadas y la pieza derivada `xl/calcChain.xml` sincronizada

#### Scenario: Neutralización de las dos fórmulas externas

- **WHEN** se genera la salida operativa
- **THEN** `D10` y `D11` contienen el valor de BD sin fórmula `[1]`, no queda ninguna referencia `[1]` nueva y el archivo se abre en Excel sin cuadro de reparación

#### Scenario: Sincronización de la cadena de cálculo

- **WHEN** se neutralizan fórmulas en la variante operativa
- **THEN** `xl/calcChain.xml` no contiene referencias a celdas sin `<f>`, todo `<f t="shared" si="n">` tiene un maestro con `ref`, y solo `sheet1.xml` y `calcChain.xml` difieren de la plantilla, con las otras 16 piezas byte-idénticas

#### Scenario: Celda no declarada mutada

- **WHEN** se inyecta un cambio en una celda fuera del inventario, en `J7:N8` o en `U49:X65`
- **THEN** el gate falla antes de devolver el `Buffer`, con un mensaje que identifica la celda o pieza no autorizada

#### Scenario: Plantilla dañada

- **WHEN** se elimina `externalLink1.xml`, se altera `printerSettings1.bin` o se cambia el área de impresión
- **THEN** el gate falla y no se entrega ningún archivo parcial

#### Scenario: Compuerta manual obligatoria

- **WHEN** los tests automáticos pasan pero no existe checklist firmada por Velco con fecha, versión de Excel y verificación visual de plano, etapas, materiales y ausencia de importes
- **THEN** el veredicto de verificación es CRITICAL y el change no se considera listo para archivarse
