import type { FastifyInstance } from 'fastify';
import type { DependenciasApi } from '../../../shared/dependencias.ts';
import { preValidar, validar } from '../../../shared/validacion.ts';
import { getDashboard } from '../application/getDashboard.ts';
import {
  ConsultaDashboardJSONSchema,
  ConsultaDashboardSchema,
  RespuestaDashboardJSONSchema,
} from './esquemas.ts';

export function registrarRutasDashboard(app: FastifyInstance, dependencias: DependenciasApi): void {
  app.get(
    '/api/dashboard',
    {
      schema: {
        description: 'Dashboard de KPIs, promedios por etapa y filas de desvío por OP',
        tags: ['dashboard'],
        querystring: ConsultaDashboardJSONSchema,
        response: { 200: RespuestaDashboardJSONSchema },
      },
      preValidation: preValidar(ConsultaDashboardSchema, (request) => request.query),
    },
    async (request) => getDashboard(dependencias, validar(ConsultaDashboardSchema, request.query)),
  );
}
