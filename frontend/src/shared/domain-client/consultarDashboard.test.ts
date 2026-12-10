import { describe, expect, it, vi } from 'vitest';
import { consultarDashboard } from './consultarDashboard.ts';

const respuestaValida = {
  kpis: {
    horasVendidasTotales: '120.00',
    horasRealesTotales: '90.00',
    eficienciaGlobal: '75.00',
    conteoPorEstado: { Terminado: 1, Atrasado: 2, 'En riesgo': 3, 'En plazo': 4 },
    tiempoPromedioCicloDias: 12,
  },
  promediosPorEtapa: [
    {
      nombreEtapa: 'Corte',
      horasVendidasTotales: '40.00',
      horasRealesTotales: '30.00',
      cantidadOps: 2,
      horasVendidasPromedio: '20.00',
      horasRealesPromedio: '15.00',
    },
  ],
  filas: [
    {
      numeroOp: 'OT-1',
      codigoPlano: 'PL-1',
      cliente: 'ACME',
      estado: 'Atrasado',
      horasVendidas: '120.00',
      horasReales: '90.00',
      desvioHoras: '30.00',
      desvioPorcentaje: '25.00',
      margenNeto: '1000.00',
    },
  ],
};

type Consulta = (url: string, init?: RequestInit) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

describe('consultarDashboard (3.1-3.2, 3.5)', () => {
  it('arma el query string omitiendo filtros vacíos y valida la respuesta', async () => {
    const consulta = vi.fn<Consulta>(async () => ({ ok: true, json: async () => respuestaValida }));

    const resultado = await consultarDashboard(
      { estado: 'Atrasado', fechaDesde: '', ordenarPor: 'horasReales' },
      consulta,
    );

    expect(consulta).toHaveBeenCalledTimes(1);
    const url = String(consulta.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('/api/dashboard?');
    expect(url).toContain('estado=Atrasado');
    expect(url).toContain('ordenarPor=horasReales');
    expect(url).not.toContain('fechaDesde=');
    expect(url).not.toContain('fechaHasta=');
    expect(url).not.toContain('orden=');
    expect(resultado.filas[0]?.numeroOp).toBe('OT-1');
  });

  it('trata una respuesta inválida como error', async () => {
    const consulta = vi.fn<Consulta>(async () => ({ ok: true, json: async () => ({ kpis: {} }) }));

    await expect(consultarDashboard({}, consulta)).rejects.toThrow();
  });

  it('triangula: envía solo estado=Atrasado', async () => {
    const consulta = vi.fn<Consulta>(async () => ({ ok: true, json: async () => respuestaValida }));
    await consultarDashboard({ estado: 'Atrasado' }, consulta);
    const url = String(consulta.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('estado=Atrasado');
    expect(url).not.toContain('ordenarPor=');
    expect(url).not.toContain('orden=');
  });

  it('triangula: envía ordenarPor=horasReales&orden=desc', async () => {
    const consulta = vi.fn<Consulta>(async () => ({ ok: true, json: async () => respuestaValida }));
    await consultarDashboard({ ordenarPor: 'horasReales', orden: 'desc' }, consulta);
    const url = String(consulta.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('ordenarPor=horasReales');
    expect(url).toContain('orden=desc');
    expect(url).not.toContain('estado=');
  });

  it('triangula 3.22c: filtro Todas (sin estado) no envía parámetro estado', async () => {
    const consulta = vi.fn<Consulta>(async () => ({ ok: true, json: async () => respuestaValida }));
    await consultarDashboard({ fechaDesde: '2026-01-01' }, consulta);
    const url = String(consulta.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('fechaDesde=2026-01-01');
    expect(url).not.toContain('estado=');
  });
});
