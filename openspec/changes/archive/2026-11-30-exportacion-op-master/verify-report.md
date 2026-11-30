# verify-report.md — C-15 exportacion-op-master

**Veredicto:** PASS

C-15 queda habilitado para cierre con la compuerta manual satisfactoria declarada por el usuario el 30/11/2026. El agente NO reabrió el artefacto en Excel ni repitió el cotejo visual: los incisos (a)–(c) son declaración humana del usuario, no verificación automatizada ni reejecutada por el agente. Este reporte NO archiva, NO commitea y NO pushea el change.

## Artefacto verificado

- Ruta: `C:\Users\navar\AppData\Local\Temp\opencode\c15-op-master-reverificado\OP_OP-C15-001_ACME Operativa S.A.xlsx`
- SHA-256: `8ACD0AC7ACFD9E5AD63C36CAA332D0F4955A38E7D11D37EA1D9E0672574F7EE2` — 119767 bytes, confirmado por lectura directa del archivo.
- Origen: OP sembrada en PostgreSQL 18.7 real (contenedor Testcontainers) para verificación técnica; NO es una OP histórica de Velco. El usuario aceptó expresamente esa evidencia para la compuerta manual de C-15.
- Plantilla oficial: `Docs/FichasExcel/A - OP-MASTER.xlsx` (SHA-256 `4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A`, 136961 bytes), sin modificación.
- Métricas OOXML verificadas por lectura del paquete: 18 piezas, 52 fórmulas = 52 entradas de `xl/calcChain.xml`, `[1]` = 0, `#REF!` = 0, una sola hoja `1640`, `_xlnm.Print_Area='1640'!$A:$S`, y solo `xl/worksheets/sheet1.xml` y `xl/calcChain.xml` difieren de la plantilla (16 piezas byte-idénticas, incluidas `xl/externalLinks/externalLink1.xml` y `xl/printerSettings/printerSettings1.bin`).

## Checklist manual

| ID | Verificación | Resultado |
|---|---|---|
| (a) | El artefacto nuevo se abre en Excel sin cuadro de reparación | CONFORME — declarado por el usuario el 30/11/2026; el agente no reabrió el archivo |
| (b) | Cotejo visual de orden, cliente, plano, etapas, materiales y ausencia de importes | CONFORME — declarado por el usuario el 30/11/2026; no reejecutado por el agente |
| (c) | Ausencia visual de importes y área de impresión `'1640'!$A:$S` | CONFORME — declarado por el usuario el 30/11/2026; el área de impresión además quedó verificada por el gate automático; no reabierto por el agente |
| (d) | Fecha de revisión, versión de Excel y responsable registrados; firma Velco | CONFORME — datos declarados por el usuario el 30/11/2026 |

## Datos de firma

- Fecha de revisión: 30-11-2026 (2026-11-30).
- Versión de Excel: 2611.
- Responsable: el usuario declaró "YO" (él mismo), en nombre de Velco. No se consigna nombre ni apellido inventado.
- Firma Velco: declarada explícitamente por el usuario el 2026-11-30 en nombre de Velco. Es una declaración humana; NO se presenta como verificación automatizada.

## Historial de la contradicción resuelta

1. El 28/11/2026 el artefacto anterior `C:\Users\navar\AppData\Local\Temp\opencode\c15-op-master\OP_OP-C15-001_ACME Operativa S.A.xlsx` (SHA-256 `D13A70CEDEB57F8FB1C007634FE8ECB72B7F5F7FBA644DB8C9FAFA88B8D846EC`, 119825 bytes) abrió en Excel como `[Reparado]`. Por ese inciso (a) contradicho, el veredicto fue CRITICAL y las tareas 7.1–7.4 volvieron a quedar sin marcar.
2. Causa técnica: `xl/calcChain.xml` tenía referencias huérfanas en `D10`, `D11`, `Q17` y `Q18` (celdas sin `<f>`) y un grupo `t="shared" si="0"` sin maestro en `Q19:Q26`; además existían celdas de texto con `t="str"` sin `<f>`.
3. Corrección con TDD: se podaron las referencias huérfanas de `calcChain.xml` y los miembros del grupo compartido sin maestro pasaron a celdas estáticas; el texto se emitió como `inlineStr`. La spec `excel-roundtrip-plantillas` y el design D3 quedaron alineados con el contrato de sincronización: 52 fórmulas = 52 entradas de `calcChain`, solo dos piezas modificadas, enlace externo y área de impresión conservados.
4. El 30/11/2026 el usuario abrió el artefacto NUEVO, declaró "bien se encuentra todo correcto" y confirmó que no apareció cuadro de reparación. Con esa declaración humana se disipa la contradicción del 28/11 y el veredicto pasa a PASS.

## Evidencia automática registrada

- C-15: 11/74 tests.
- Dominio: 20/135 tests.
- Typechecks: 0/0/0.
- `openspec validate --specs --strict`: 46 passed / 0 failed.
- Hashes: plantilla `4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A` (136961 bytes); artefacto verificado `8ACD0AC7ACFD9E5AD63C36CAA332D0F4955A38E7D11D37EA1D9E0672574F7EE2` (119767 bytes); artefacto histórico `[Reparado]` `D13A70CEDEB57F8FB1C007634FE8ECB72B7F5F7FBA644DB8C9FAFA88B8D846EC` (119825 bytes).

## Nota de gobernanza

La autorización de commit/push/archive dada el 28/11/2026 quedó SIN EFECTO al basarse en evidencia contradicha. El change queda habilitado para cierre, pero se requiere confirmación explícita y NUEVA del usuario antes de archivarlo, hacer commit o push. No se declara archivado.
