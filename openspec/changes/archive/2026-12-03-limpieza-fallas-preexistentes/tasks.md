## 1. Preparación y guardas

- [x] 1.1 Confirmar la decisión D2 del `design.md` con el usuario antes de aplicar cambios: mantener `inlineStr` en el test (recomendada) vs cambiar patcher a `t="str"`. No iniciar implementación de la falla 2 sin confirmación explícita. **Confirmado por usuario en esta sesión: D2=inlineStr.**
- [x] 1.2 Verificar línea base de las 3 suites afectadas en modo lectura (solo ejecución de tests, sin editar código): `backend/test/exportacion-costeo/verify-report.test.ts`, `backend/test/excel-template-spike/op.test.ts`, `backend/test/fundacion/alcance.test.ts`. Registrar el conteo de fallos observados para contrastar con el GREEN.

## 2. Falla 1 — verify-report de C-14 apunta a ruta pre-archive

- [x] 2.1 RED confirmado: `backend/test/exportacion-costeo/verify-report.test.ts` falla porque `rutaReporte` apunta a `openspec/changes/exportacion-costeo/verify-report.md` (inexistente) y `leerReporte()` devuelve `''`.
- [x] 2.2 GREEN mínimo: actualizar `rutaReporte` para apuntar a `openspec/changes/archive/2026-11-27-exportacion-costeo/verify-report.md`, sin modificar aserciones ni el reporte archivado.
- [x] 2.3 Verificar: ejecutar `backend/test/exportacion-costeo/verify-report.test.ts` y confirmar 0 fallos. Confirmar que `openspec/changes/archive/2026-11-27-exportacion-costeo/verify-report.md` no tiene cambios.

## 3. Falla 2 — contrato OOXML `inlineStr` en OP-MASTER (sujeta a D2)

- [x] 3.1 RED confirmado: los casos 3.2 y 3.4×2 de `backend/test/excel-template-spike/op.test.ts` fallan por esperar `t="str"><v>...</v></c>` en D10/D11 mientras el patcher emite `inlineStr`.
- [x] 3.2 GREEN mínimo (si D2 aprobada): actualizar las aserciones de D10/D11 en 3.2 y 3.4×2 para esperar `<c r="D10" s="71" t="inlineStr"><is><t>...</t></is></c>` (y equivalente D11), preservando valor, estilo, ausencia de `<f>` y las aserciones de O7/J7:N8/sharedStrings.
- [x] 3.3 TRIANGULATE: confirmar que los dos casos parametrizados de 3.4 (`plano` con valor y `null`) siguen cubriendo ambas ramas y que 3.1, 3.5×2, 3.6 permanecen verdes sin modificación.
- [x] 3.4 Verificar: ejecutar `backend/test/excel-template-spike/op.test.ts` completo y confirmar 0 fallos. No modificar `Docs/FichasExcel/A - OP-MASTER.xlsx`, patcher, xml ni inventario salvo que D2 se reemplace por la alternativa de patcher con aprobación explícita.

## 4. Falla 3 — falso positivo de alcance anti-auth en tests

- [x] 4.1 RED confirmado: `backend/test/fundacion/alcance.test.ts` falla por matchear literales `PIN`/`RBAC`/`login` en `frontend/src/features/exportacion/verificacionR2R5R6.test.ts`.
- [x] 4.2 GREEN mínimo: excluir archivos `*.test.ts` y `*.test.tsx` del conjunto `fuentes` (o filtrar por sufijo antes de la aserción), manteniendo el escaneo sobre código de producción en `backend/src`, `frontend/src`, `packages/domain/src`.
- [x] 4.3 TRIANGULATE: agregar o ajustar un caso de prueba que demuestre (a) un archivo de test con literales auth no falla, y (b) un archivo de producción/harness simulado o fixture equivalente sí sería detectado por la misma regla; si se usa fixture temporal, limpiarlo. Mantener la intención R5.
- [x] 4.4 Verificar: ejecutar `backend/test/fundacion/alcance.test.ts` y confirmar 0 fallos. No modificar `frontend/src/features/exportacion/verificacionR2R5R6.test.ts`. No agregar auth real (R5).

## 5. Verificación y cierre de propose

- [x] 5.1 Ejecutar las 3 suites afectadas juntas y confirmar señal verde sin regresiones en esos archivos.
- [x] 5.2 Ejecutar `openspec validate limpieza-fallas-preexistentes --strict` y dejar el change válido.
- [x] 5.3 Confirmar que no hubo cambios en `CHANGES.md`, `AGENTS.md`, `CLAUDE.md`, `knowledge-base/`, `Docs/`, plantillas `.xlsx`, artefactos archivados ni código de producto; no hubo build, commit ni push.