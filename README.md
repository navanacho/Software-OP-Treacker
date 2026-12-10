# Sistema de seguimiento de producción

Aplicación web para planificar, seguir y analizar órdenes de producción en un taller. La idea general es centralizar en un solo lugar el estado real de cada orden: qué se fabricó, en qué etapa está, cuánto se vendió, cuánto costó en horas/materiales y qué desvíos hubo respecto de lo planificado.

## Idea general

El sistema parte de una necesidad concreta: reemplazar el seguimiento disperso (planillas sueltas, mensajes, memoria operativa) por un tablero único y trazable. Cada orden de producción concentra su información operativa y económica, y a partir de esos datos la aplicación calcula indicadores de avance, consumo de horas y desvíos.

El dominio de negocio se modela como lógica pura (sin dependencias de framework), y la interfaz/API consumen ese modelo a través de contratos explícitos. Esto permite que las reglas de cálculo sean testeables y que la persistencia o la UI puedan cambiar sin reescribir el negocio.

## Funcionalidades

- **Tablero de producción**: listado de órdenes con KPIs generales, tira de flujo por etapa, filtros (cliente, estado, etapa actual, búsqueda) y tarjetas con semáforo/estado.
- **Gestión de órdenes de producción (OP)**: alta y edición de OPs con número de OP, identificador de plano, cliente, descripción de pieza, fecha de entrega, monto vendido y observaciones.
- **Etapas por orden**: etapas configurables por OP (precarga por defecto, alta/baja/reordenamiento), marcado de etapa completada y cálculo automático de avance/etapa actual.
- **Registro de horas**: carga y edición de partes de horas por orden (operario, fecha, horas, etapa, observación) para comparar horas reales vs. horas vendidas.
- **Materiales por orden**: carga de materiales con tipo (MP / insumos / tercerizados), cantidad, unidad y costos cotizados/reales.
- **Cálculo de indicadores**: avance, días restantes/etiqueta de plazo, semáforo, consumo de horas, desvío de horas, comparativa por etapa y margen (calculados, no persistidos como dato manual).
- **Dashboard**: KPIs globales, promedios por etapa y tabla de desvíos por OP para análisis de desempeño.
- **Exportación**: descarga de planillas Excel basadas en plantillas oficiales (variantes operativa/costeo) y vista imprimible.
- **Configuración**: parámetros globales del sistema (valor hora estándar, días de alerta de riesgo, % de avance de riesgo, etapas por defecto).
- **Clientes**: alta/reutilización de clientes al crear órdenes.
- **Salud de la API**: endpoint de health para verificación operativa.

## Tecnologías y para qué se usan

| Tecnología | Uso en el proyecto |
|---|---|
| **TypeScript (estricto)** | Lenguaje único en todo el stack (dominio, backend, frontend) para tipado estático y contratos compartidos. |
| **Node.js** | Runtime del backend y de las herramientas de desarrollo. |
| **React + Vite** | Frontend SPA: React para la UI por componentes y Vite para desarrollo/servidor local y empaquetado. |
| **React Router** | Enrutado de la SPA (tablero, dashboard, alta/edición/detalle de OP, configuración, salud). |
| **TanStack Query** | Manejo de estado de servidor en frontend (fetch, caché, invalidación y recarga de datos). |
| **CSS Modules** | Estilos con alcance por componente, evitando colisiones globales. |
| **Zod** | Validación de esquemas/contratos en runtime (payloads y respuestas) en frontend y backend. |
| **Fastify** | API HTTP del backend: rutas, validación, manejo de errores y documentación OpenAPI. |
| **@fastify/swagger** | Exposición de la documentación OpenAPI de la API. |
| **Prisma** | ORM y capa de acceso a datos sobre PostgreSQL (esquema, migraciones, cliente). |
| **PostgreSQL** | Base de datos relacional principal (órdenes, etapas, materiales, horas, clientes, configuración). |
| **Docker Compose** | Levante reproducible de PostgreSQL en desarrollo. |
| **exceljs** | Lectura/relleno de plantillas `.xlsx` oficiales para la exportación (sin generar planillas desde cero). |
| **Vitest** | Framework de pruebas unitarias/integración en dominio, backend y frontend. |
| **Testing Library + jsdom** | Pruebas de componentes React centradas en comportamiento. |
| **Testcontainers (PostgreSQL)** | Tests de integración contra una base PostgreSQL real en contenedor. |

## Arquitectura (resumen)

- **Monorepo por workspaces**: `packages/domain` (dominio puro), `backend` (API + adaptadores), `frontend` (SPA).
- **Dominio puro**: las reglas y cálculos viven en `packages/domain` sin importar Fastify/Prisma/React/exceljs.
- **Puertos y adaptadores**: cada feature del backend separa aplicación/dominio de adaptadores `http` y `prisma` (y `excel` para exportación).
- **Fuente de verdad calculada**: indicadores (avance, horas totales, costos, margen, semáforo) se derivan de datos base; no se persisten como valores manuales duplicados.

## Estructura del repositorio

```text
.
├── packages/
│   └── domain/          # Modelo y reglas de negocio (TypeScript puro)
├── backend/             # API Fastify + Prisma + exportación Excel
│   ├── src/features/    # Features por módulo (http/application/prisma/...)
│   └── prisma/          # Esquema, migraciones y seed
├── frontend/            # SPA React + Vite
│   └── src/features/    # Features de UI (tablero, ordenes, dashboard, etc.)
├── Docs/                # Documentos funcionales y de diseño
├── knowledge-base/      # Base de conocimiento del proyecto
├── openspec/            # Especificaciones y cambios (flujo de trabajo)
└── docker-compose.yml   # PostgreSQL local
```

## Puesta en marcha (desarrollo)

### Prerrequisitos

- Node.js (ver versión declarada en `package.json`)
- npm
- Docker Desktop (para PostgreSQL)

### 1) Instalar dependencias

```bash
npm install
```

### 2) Configurar variables de entorno

Copiar `.env.example` a `.env` y ajustar valores locales (credenciales de DB, puerto, CORS, zona horaria, rutas de plantillas).

### 3) Levantar la base de datos

```bash
npm run db:up
```

### 4) Aplicar migraciones y seed

```bash
npm run --workspace backend exec prisma migrate deploy
npm run db:seed
```

> Nota: el proyecto declara `node 26.13.1` en `engines`. Si usás una versión de Node anterior, algunos scripts de ejecución directa de TypeScript pueden requerir un runner compatible (por ejemplo `tsx`).

### 5) Levantar backend y frontend

Backend (API):

```bash
npm run dev --workspace backend
```

Frontend (SPA):

```bash
npm run dev --workspace frontend
```

Por defecto: API en `http://127.0.0.1:3001` (health en `/api/health`) y frontend en `http://127.0.0.1:5173`.

## Pruebas

```bash
npm test          # tests por workspace
npm run typecheck # chequeo de tipos por workspace
npm run verify    # typecheck + tests
```

## Skills y prácticas de trabajo

- **Modelado de dominio**: reglas de negocio puras, contratos explícitos y separación dominio/infraestructura.
- **API y persistencia**: diseño de endpoints REST, validación de contratos, modelado relacional y migraciones.
- **Frontend moderno**: componentes React, routing, estado de servidor, manejo de formularios/estados de carga y error.
- **Testing disciplinado**: TDD estricto (RED → GREEN → TRIANGULATE → REFACTOR), tests de dominio puros y tests de integración con BD real.
- **Exportación documental**: manipulación de plantillas Excel preservando estructura.
- **DevOps local**: orquestación de servicios con Docker Compose.
- **Flujo de especificación**: trabajo guiado por especificaciones/cambios (OpenSpec) y base de conocimiento del proyecto para mantener trazabilidad entre requisitos, diseño e implementación.
