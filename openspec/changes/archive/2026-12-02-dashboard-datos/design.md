## Context

C-08 dejó las reglas canónicas de horas (`calcularHorasVendidasTotales`, `calcularHorasRealesTotales`, `calcularDesvioHoras`, `calcularConsumoHoras`, `evaluarAlertaDesvio`), C-03/C-04 el semáforo, el avance y los DTOs de tarjeta/detalle, y C-11 la `comparativaPorEtapa` y `margenReal`. Hoy no existe ninguna capa que agregue esos derivados a escala de cartera: el dashboard (HU-21) no tiene funciones puras de agregación ni contrato HTTP, y C-18 (UI) los necesita sin recalcular en React (RN-GLOBAL-02, RN-DASH-03, R2/R3).

El proyecto ya tiene un patrón estable para el flujo de lectura: puerto de repositorio en `application/ports`, adaptador Prisma de solo lectura en `prisma/`, caso de uso en `application/` y ruta Fastify con esquemas Zod en `http/` (ver `backend/src/features/ordenes/`). C-17 reutiliza ese patrón pero añade un puerto de lectura dedicado para evitar N+1 al juntar etapas, partes de horas y materiales de todas las OP.

## Goals / Non-Goals

**Goals:**

- Producir en `packages/domain/src/dashboard/` los cinco agregados de HU-21 reutilizando las reglas ya existentes, sin reimplementar fórmulas ni persistir resultados.
- Definir un contrato HTTP único `GET /api/dashboard` con filtro por fecha comprometida y por estado, y ordenamiento determinista por cualquiera de las columnas expuestas.
- Aislar los bordes numéricos (división por cero, OP sin etapas, cartera vacía) en el dominio para que React solo renderice.
- Cubrir cada agregado y el orden con TDD puro y verificar el contrato contra PostgreSQL real.

**Non-Goals:**

- UI, tokens, navegación o design system (C-18).
- Persistencia de agregados, columnas derivadas o migraciones (R3).
- Auth, PIN o RBAC (R5).
- Analítica histórica avanzada ni tendencias (HU-17 es Fase 2).
- Modificar `GET /api/ops`, `comparativaPorEtapa`, `margenReal` ni el esquema de datos.
- Tarifa horaria por etapa (IN-02 diferida).

## Decisions

1. **Cinco funciones puras + un ordenamiento, sin fórmulas nuevas.** `packages/domain/src/dashboard/` expone `calcularKpisGlobales`, `conteoPorEstado`, `tiempoPromedioCiclo`, `promedioPorEtapa` y `filaDesvioOp` (nombres exigidos por C-17), más `ordenarFilasDesvio` y un helper de días de calendario. Cada una compone las funciones canónicas: `filaDesvioOp` arma la fila desde `TarjetaOrdenDTO` (`calcularSemaforo`/`calcularAvance` ya aplicados en `construirTarjetaOrden`) y aplica `calcularDesvioHoras`, `100 - porcentajeConsumo` y `margenReal`; `promedioPorEtapa` agrega filas de `comparativaPorEtapa`; `calcularKpisGlobales` suma las filas con `calcularHorasVendidasTotales`/`calcularHorasRealesTotales` y calcula eficiencia con `calcularConsumoHoras`. Se reexporta todo desde `packages/domain/src/index.ts`. *Alternativa descartada:* reimplementar sumas/porcentajes en el dashboard o en el handler — duplica RN-GLOBAL-02 y rompe R2/R3.

2. **`estado` = `EstadoSemaforo` (cuatro valores), reutilizando el semáforo canónico.** No existe columna `estado` en `ordenes_trabajo`; el único estado derivado y ya especificado es el semáforo (`Terminado`, `Atrasado`, `En riesgo`, `En plazo`), y `listOps` ya filtra por ese enum. El campo `estado` de cada fila y el filtro/ex conteo usan ese mismo enum, y `conteoPorEstado` cuenta los cuatro valores. La agrupación de HU-21 «Todas / Activas / Terminadas» se resuelve como presentación en C-18: `Terminado` es la única columna «Terminadas» y las otras tres son «Activas». *Alternativa descartada:* inventar un enum de ciclo de vida `activas/terminadas` — no tiene respaldo en el modelo, obligaría a doble taxonomía y rompería la reutilización de RN-SEMAFORO. **Decisión a confirmar con el humano (Open Question 1).**

3. **`desvioPorcentaje` con signo de ahorro y respaldo en la división canónica.** Se define como `100 - porcentajeConsumo`, donde `porcentajeConsumo` es el resultado de `calcularConsumoHoras` (C-08). Positivo = ahorro de horas, coherente con `desvioHoras = vendidas - reales`. Con horas vendidas `0`, `porcentajeConsumo` es `null` y por lo tanto `desvioPorcentaje` es `null` (RN-HORAS-06), sin división por cero ni excepción. *Alternativa descartada:* calcular `(vendidas - reales) / vendidas` con una fórmula propia — duplica la regla y puede divergir del consumo mostrado en la tarjeta.

4. **Ciclo promedio = días de calendario entre `fecha_ingreso` y `fecha_entrega`, nunca fechas de imputación.** `tiempoPromedioCiclo` promedia la diferencia en días de calendario entre las dos fechas de planificación de cada OP filtrada; no usa `registros_horas.fecha` ni fechas de ejecución (RN-DASH-02). Sin OPs en el rango, devuelve `null`. La diferencia se calcula sobre medianoches UTC para evitar corrimientos por zona horaria; es un helper de fechas, no una regla de negocio duplicada.

5. **`promedioPorEtapa` agrupa por nombre de etapa, no por `id`.** Los `etapas_orden.id` son por OP, así que la misma etapa lógica (`Corte`, `Soldadura`, …) tiene ids distintos entre OPs. Se agrupa por `nombreEtapa` normalizado y se conserva el bucket `Sin etapa` de `comparativaPorEtapa`. Por etapa se devuelven totales de horas vendidas/reales, cantidad de OPs que la contienen y promedio por OP. El promedio se calcula con una división decimal exacta (nuevo helper `dividir` en `packages/domain/src/decimal/`, escala 2, `null` si el divisor es `0`), sin `number` ni redondeo comercial en el dominio. *Alternativa descartada:* promediar con `number`/`toFixed` — introduce coma flotante (R9/RN-MARGEN-05). *Alternativa descartada:* agrupar por id — fragmenta la misma etapa en una fila por OP.

6. **Ordenamiento determinista en el dominio, expuesto en el contrato.** `ordenarFilasDesvio(filas, clave, direccion)` compara columnas numéricas como decimal exacto (`comparar`) y columnas de texto con `localeCompare', con desempate estable por `numeroOp` ascendente. El endpoint acepta `ordenarPor` (una de las nueve columnas) y `orden` (`asc`/`desc`), por defecto `numeroOp asc`. Esto da a C-18 un contrato estable sin que el componente implemente comparaciones de negocio. *Alternativa descartada:* ordenar solo en React — obliga a duplicar comparación decimal y no es verificable desde la API.

7. **Puerto de lectura dedicado para evitar N+1.** `DashboardRepository` expone un único método `listarParaDashboard()` que devuelve, por OP, cabecera + cliente + etapas + partes de horas + materiales en una lectura de solo lectura (Prisma `findMany` con `include`). El caso de uso `getDashboard` deriva semáforo/avance con `construirTarjetaOrden`, filtra por `fechaEntrega` y por `estado`, arma filas, ciclos y comparativas, y ordena. No hay métodos de escritura. *Alternativa descartada:* reutilizar `OpRepository` + tres consultas más — más viajes y cableado, y mezcla responsabilidades de features. *Alternativa descartada:* filtrar por estado en SQL — el estado es derivado y no existe como columna (R3).

8. **Filtro de período sobre `fecha_entrega` con bordes inclusivos y rótulo `Fecha comprometida`.** `fechaDesde`/`fechaHasta` incluyen las fechas límite (`>=`/`<=`), igual que `listOps`. El contrato documenta el significado en la descripción del query param y el DTO no transporta horas de imputación ni de ejecución. La validación Zod exige fechas de calendario y `fechaDesde <= fechaHasta`, con HTTP 422 ante error, reutilizando el patrón de `ordenes/http/esquemas.ts`.

9. **Contrato de respuesta y DTO tipados en Zod.** `GET /api/dashboard` responde `{ kpis, promediosPorEtapa, filas }`. `kpis` = `{ horasVendidasTotales, horasRealesTotales, eficienciaGlobal (null si vendidas 0), conteoPorEstado (4 claves), tiempoPromedioCicloDias (null si no hay OPs) }`. `filas[]` = `{ numeroOp, codigoPlano (null), cliente (null), estado, horasVendidas, horasReales, desvioHoras, desvioPorcentaje (null), margenNeto }`, todas las cantidades como cadena decimal exacta. Los esquemas JSON se generan con `z.toJSONSchema` para Swagger, como en el resto del backend. *Alternativa descartada:* devolver números en coma flotante — rompe la precisión decimal del proyecto.

10. **Pruebas: TDD puro para reglas y PostgreSQL real para el contrato.** En `packages/domain/src/dashboard/*.test.ts` se cubre cada función con al menos dos casos (RED → GREEN → TRIANGULATE → REFACTOR), incluyendo cartera vacía, divisiones por cero, OP sin etapas, signo del desvío y orden por cada columna en ambos sentidos con desempate. En `backend/test/dashboard-datos/` se usa `@testcontainers/postgresql` con `postgres:18.7` y datos sembrados para verificar bordes de fecha comprometida, filtro por estado, orden y respuesta; un test consulta `information_schema.columns` para asegurar que no existan columnas de agregados en `ordenes_trabajo` (R1, R3, R10). Los esquemas Zod tienen test unitario puro.

## Risks / Trade-offs

- **[Taxonomía de `estado` distinta a «Activas/Terminadas» de HU-21] →** se adopta `EstadoSemaforo` por consistencia con `listOps` y con el único estado derivado existente; C-18 mapea la vista de tres opciones y la decisión queda registrada como Open Question 1 para confirmación humana.
- **[Ciclo calculado sobre fechas planificadas, no ejecutadas] →** respeta RN-DASH-02 (nunca imputación/ejecución); si Velco quisiera un ciclo real se requeriría un change posterior con datos de cierre, hoy inexistentes.
- **[Cartera completa en memoria por request] →** el adaptador lee todas las OP; es aceptable para el volumen del MVP (una sola persona, taller único), pero si la cartera crece se evaluará paginación o agregación SQL sin persistir derivados.
- **[Nuevo helper `dividir` en decimal] →** se agrega con tests propios y escala fija 2; no cambia las operaciones existentes ni el formato de cadenas del contrato.
- **[Ordenamiento server-side vs. cliente] →** se ofrece en el endpoint para estabilidad y trazabilidad; C-18 puede ordenar localmente solo como optimización de UI, sin recalcular valores derivados.
- **[Acoplamiento a `contextoTarjeta` para el semáforo] →** el caso de uso reutiliza la lectura de configuración y el reloj ya existentes; no se introduce ninguna regla de semáforo en el feature de dashboard.

## Migration Plan

Sin cambios de esquema ni de datos: no hay migraciones, columnas derivadas ni instantáneas. El despliegue publica el paquete `@velco/domain` con los nuevos agregados, cablea el puerto `dashboard` en `DependenciasApi` y registra la ruta. El frontend no cambia hasta C-18. Rollback = revertir el commit y reinstalar el bundle anterior; sin restauración de datos.

## Open Questions

- **OQ-1:** ¿El filtro/estado del dashboard usa `EstadoSemaforo` (propuesta, consistente con `listOps`) o un enum de ciclo de vida `Todas/Activas/Terminadas`? Se propone `EstadoSemaforo` y dejar la agrupación de tres opciones como presentación de C-18.
- **OQ-2:** ¿La etiqueta visible del desvío porcentual debe mostrar el signo de ahorro (propuesta: positivo = ahorro, `100 - %consumo`) o el consumo directo? C-18 confirma el rótulo; el contrato usa el signo de ahorro.
- **OQ-3:** ¿El «tiempo de ciclo» es el planificado `fecha_ingreso → fecha_entrega` (propuesta, único dato disponible y coherente con RN-DASH-02) o se espera un ciclo real de ejecución? Hoy no hay dato de cierre real.
- **OQ-4:** ¿El ordenamiento interactivo lo resuelve la API (propuesta, params `ordenarPor`/`orden`) o C-18 ordena en el cliente? Se provee en la API para estabilidad del contrato.
- IN-02 (tarifa por etapa) sigue diferida a Fase 2; C-17 solo usa la tasa global vigente vía `contextoTarjeta`.
