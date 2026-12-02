import { describe, expect, it } from 'vitest';
import { buildApp } from '../../src/features/salud/http/app.ts';
import type { DependenciasApi } from '../../src/shared/dependencias.ts';
import type { OrdenDashboard } from '../../src/features/dashboard/application/ports/DashboardRepository.ts';
import type { Configuracion, NuevoRegistroHora, RegistroHora } from '@velco/domain';

const ZONA = 'America/Argentina/Mendoza';
const INSTANTE = new Date('2026-03-08T12:00:00.000Z');

function crearOrden(id: string, numeroOp: string, fechaEntrega: string, horasReales: string, codigoPlano: string | null = null, cliente: string | null = 'ACME'): OrdenDashboard {
  return {
    orden: {
      id, numeroOp, codigoPlano, clienteId: 'c1', descripcionPieza: 'P',
      fechaIngreso: '2026-03-01', fechaEntrega, montoVendido: '1000.00', observaciones: null,
      createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '2026-03-01T00:00:00.000Z',
    },
    clienteNombre: cliente,
    etapas: [{ id: `e-${id}`, ordenId: id, nombre: 'Corte', ordenSecuencia: 1, completada: false, horasVendidas: '10.00' }],
    partesHoras: [{ etapaId: `e-${id}`, horas: horasReales }],
    materiales: [],
  };
}

function crearDependencias(filas: readonly OrdenDashboard[]): DependenciasApi {
  return {
    ops: { crear: async () => { throw new Error('no'); }, actualizar: async () => null, buscarPorId: async () => null, buscarPorNumeroOp: async () => null, buscarPorCodigoPlano: async () => null, listarConEtapas: async () => [] },
    etapas: { crearVarias: async () => [], listarPorOrden: async () => [], buscarPorId: async () => null, actualizarCompletada: async () => null, eliminar: async () => {}, actualizarSecuencia: async () => {} },
    clientes: { crear: async () => ({ id: 'c1', nombre: 'ACME', createdAt: '' }), buscarPorNombre: async () => null, buscarPorId: async () => null },
    materiales: { crearVarios: async () => [], listarPorOrden: async () => [] },
    horas: {
      crear: async (d: NuevoRegistroHora): Promise<RegistroHora> => ({ id: 'h1', ordenId: d.ordenId, etapaId: d.etapaId ?? null, operario: d.operario, fecha: d.fecha, horas: d.horas, createdAt: '', observacion: d.observacion ?? null }),
      listarPorOrden: async () => [], totalHorasReales: async () => '0.00', listarPorOrdenes: async () => [], buscarPorId: async () => null, actualizar: async () => null, eliminar: async () => false,
    },
    configuracion: {
      obtener: async () => ({ id: 1, valorHoraEstandar: '50.00', diasAlertaRiesgo: 3, porcentajeAvanceRiesgo: 80, etapasDefault: ['Corte'] }),
      actualizar: async (c: Configuracion) => c,
    },
    unidadTrabajoOps: { ejecutar: async <T>(op: (r: never) => Promise<T>) => op({} as never) },
    unidadTrabajoHoras: { ejecutar: async <T>(op: (r: never) => Promise<T>) => op({} as never) },
    dashboard: { listarParaDashboard: async () => filas },
    reloj: { ahora: () => INSTANTE },
    zonaHoraria: ZONA,
  } as unknown as DependenciasApi;
}

describe('6.4/6.5 ruta GET /api/dashboard', () => {
  it('responde 200 con contrato {kpis,promediosPorEtapa,filas}', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([crearOrden('1', 'OP-1', '2026-03-20', '5.00')]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard' });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body).toHaveProperty('kpis');
      expect(body).toHaveProperty('promediosPorEtapa');
      expect(body).toHaveProperty('filas');
      expect(body.filas[0]).toMatchObject({ numeroOp: 'OP-1', horasVendidas: '10.00', horasReales: '5.00' });
    } finally { await app.close(); }
  });

  it('ordena por parámetro ordenarPor/orden (RN-DASH-01)', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([
      crearOrden('1', 'OP-1', '2026-03-20', '9.00'),
      crearOrden('2', 'OP-2', '2026-03-20', '100.00'),
      crearOrden('3', 'OP-3', '2026-03-20', '10.00'),
    ]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard?ordenarPor=horasReales&orden=desc' });
      expect(res.statusCode).toBe(200);
      expect(res.json().filas.map((f: { horasReales: string }) => f.horasReales)).toEqual(['100.00', '10.00', '9.00']);
    } finally { await app.close(); }
  });

  it('rechaza rango invertido con 422', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard?fechaDesde=2026-03-31&fechaHasta=2026-03-01' });
      expect(res.statusCode).toBe(422);
    } finally { await app.close(); }
  });

  it('rechaza estado inválido con 422', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard?estado=Inventado' });
      expect(res.statusCode).toBe(422);
    } finally { await app.close(); }
  });

  it('rechaza ordenarPor inválido con 422', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard?ordenarPor=margen' });
      expect(res.statusCode).toBe(422);
    } finally { await app.close(); }
  });

  it('devuelve cartera vacía con 200 (RN-GLOBAL-03)', async () => {
    const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '' }, crearDependencias([]));
    try {
      const res = await app.inject({ method: 'GET', url: '/api/dashboard' });
      expect(res.statusCode).toBe(200);
      expect(res.json().filas).toEqual([]);
    } finally { await app.close(); }
  });
});
