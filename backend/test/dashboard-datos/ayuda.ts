import type { PrismaClient } from '@prisma/client';
import { crearDependencias } from '../../src/shared/dependencias.ts';
import type { DependenciasApi } from '../../src/shared/dependencias.ts';
import { conBase, hayDocker } from '../core-order-models/contenedor.ts';

export { hayDocker };

export const ZONA_PRUEBA = 'America/Argentina/Mendoza';
export const INSTANTE_FIJO = new Date('2026-03-08T12:00:00.000Z');

export interface ContextoDashboard {
  readonly prisma: PrismaClient;
  readonly dependencias: DependenciasApi;
}

export async function conBaseDashboard<T>(accion: (ctx: ContextoDashboard) => Promise<T>): Promise<T> {
  return conBase(async ({ prisma }) => {
    const dependencias = crearDependencias(prisma, ZONA_PRUEBA);
    const fijas: DependenciasApi = {
      ...dependencias,
      reloj: { ahora: () => INSTANTE_FIJO },
    };
    return accion({ prisma, dependencias: fijas });
  });
}
