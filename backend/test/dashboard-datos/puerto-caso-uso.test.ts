import { describe, expect, it } from 'vitest';
import type { EstadoSemaforo } from '@velco/domain';
import { getDashboard } from '../../src/features/dashboard/application/getDashboard.ts';
import type { DashboardRepository, OrdenDashboard } from '../../src/features/dashboard/application/ports/DashboardRepository.ts';
import type { ConfiguracionRepository } from '../../src/features/configuracion/application/ports/ConfiguracionRepository.ts';
import type { Reloj } from '../../src/shared/reloj.ts';

const ZONA = 'America/Argentina/Mendoza';
const INSTANTE = new Date('2026-03-08T12:00:00.000Z');

function crearConfiguracion(): ConfiguracionRepository {
  return {
    obtener: async () => ({
      id: 1,
      valorHoraEstandar: '50.00',
      diasAlertaRiesgo: 3,
      porcentajeAvanceRiesgo: 80,
      etapasDefault: ['Corte'],
    }),
    actualizar: async (c) => c,
  };
}

function crearDependencias(repo: DashboardRepository) {
  const reloj: Reloj = { ahora: () => INSTANTE };
  return { dashboard: repo, configuracion: crearConfiguracion(), reloj, zonaHoraria: ZONA };
}

function crearOrdenDashboard(cambios: Partial<OrdenDashboard> = {}): OrdenDashboard {
  return {
    orden: {
      id: 'op-1',
      numeroOp: 'OP-001',
      codigoPlano: 'PL-1',
      clienteId: 'cli-1',
      descripcionPieza: 'Pieza',
      fechaIngreso: '2026-03-01',
      fechaEntrega: '2026-03-15',
      montoVendido: '1000.00',
      observaciones: null,
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    },
    clienteNombre: 'ACME',
    etapas: [
      {
        id: 'e1',
        ordenId: 'op-1',
        nombre: 'Corte',
        ordenSecuencia: 1,
        completada: false,
        horasVendidas: '10.00',
      },
    ],
    partesHoras: [{ etapaId: 'e1', horas: '5.00' }],
    materiales: [],
    ...cambios,
  };
}

function crearRepo(filas: readonly OrdenDashboard[]): DashboardRepository {
  return { listarParaDashboard: async () => filas };
}

describe('6.1 getDashboard - puerto y caso de uso', () => {
  it('filtra por fecha_entrega inclusiva y excluye fuera de rango (RN-DASH-02)', async () => {
    const dentro = crearOrdenDashboard();
    const bordeDesde = crearOrdenDashboard({
      orden: { ...crearOrdenDashboard().orden, id: 'op-2', numeroOp: 'OP-002', fechaEntrega: '2026-03-10' },
    });
    const bordeHasta = crearOrdenDashboard({
      orden: { ...crearOrdenDashboard().orden, id: 'op-3', numeroOp: 'OP-003', fechaEntrega: '2026-03-20' },
    });
    const fuera = crearOrdenDashboard({
      orden: { ...crearOrdenDashboard().orden, id: 'op-4', numeroOp: 'OP-004', fechaEntrega: '2026-03-21' },
    });
    const repo = crearRepo([dentro, bordeDesde, bordeHasta, fuera]);

    const resultado = await getDashboard(crearDependencias(repo), {
      fechaDesde: '2026-03-10',
      fechaHasta: '2026-03-20',
    });

    expect(resultado.filas.map((f) => f.numeroOp)).toEqual(
      ['OP-001', 'OP-002', 'OP-003'],
    );
  });

  it('filtra por estado derivado sin comparar fechas en el handler (RN-DASH-02/RN-SEMAFORO)', async () => {
    const atrasada = crearOrdenDashboard({
      orden: { ...crearOrdenDashboard().orden, id: 'op-a', numeroOp: 'OP-A', fechaEntrega: '2026-03-01' },
    });
    const enPlazo = crearOrdenDashboard({
      orden: { ...crearOrdenDashboard().orden, id: 'op-b', numeroOp: 'OP-B', fechaEntrega: '2026-03-20' },
    });
    const repo = crearRepo([atrasada, enPlazo]);

    const resultado = await getDashboard(crearDependencias(repo), { estado: 'Atrasado' as EstadoSemaforo });

    expect(resultado.filas).toHaveLength(1);
    expect(resultado.filas[0]?.estado).toBe('Atrasado');
    expect(resultado.filas[0]?.numeroOp).toBe('OP-A');
    expect(resultado.kpis.conteoPorEstado.Atrasado).toBe(1);
    expect(resultado.kpis.conteoPorEstado['En plazo']).toBe(0);
  });

  it('devuelve cartera vacía con KPIs en cero y arreglos vacíos sin error (RN-GLOBAL-03)', async () => {
    const repo = crearRepo([]);
    const resultado = await getDashboard(crearDependencias(repo), {});
    expect(resultado.filas).toEqual([]);
    expect(resultado.promediosPorEtapa).toEqual([]);
    expect(resultado.kpis).toEqual({
      horasVendidasTotales: '0.00',
      horasRealesTotales: '0.00',
      eficienciaGlobal: null,
      conteoPorEstado: { Terminado: 0, Atrasado: 0, 'En riesgo': 0, 'En plazo': 0 },
      tiempoPromedioCicloDias: null,
    });
  });

  it('DashboardRepository expone solo listarParaDashboard (solo lectura) (RN-DASH-03)', () => {
    const repo: DashboardRepository = { listarParaDashboard: async () => [] };
    expect(Object.keys(repo).sort()).toEqual(['listarParaDashboard']);
  });
});
