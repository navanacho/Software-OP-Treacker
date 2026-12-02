import { describe, expect, it } from 'vitest';
import type { EstadoSemaforo } from '../costos/contrato.ts';
import { calcularHorasVendidasTotales } from '../etapas/horas-vendidas.ts';
import { calcularConsumoHoras, calcularHorasRealesTotales } from '../horas/reglas.ts';
import { calcularKpisGlobales, conteoPorEstado, tiempoPromedioCiclo } from './kpis-globales.ts';

const fila = (horasVendidas: string, horasReales: string, estado: EstadoSemaforo) => ({
  horasVendidas,
  horasReales,
  estado,
});

describe('C-17 conteoPorEstado RN-DASH-03', () => {
  it('cuenta las OPs por cada valor del semáforo canónico (RN-DASH-03)', () => {
    expect(conteoPorEstado(['En plazo', 'En plazo', 'Atrasado'])).toEqual({
      Terminado: 0,
      Atrasado: 1,
      'En riesgo': 0,
      'En plazo': 2,
    });
  });

  it('devuelve las cuatro claves en cero para una cartera vacía (RN-DASH-03, RN-GLOBAL-03)', () => {
    expect(conteoPorEstado([])).toEqual({
      Terminado: 0,
      Atrasado: 0,
      'En riesgo': 0,
      'En plazo': 0,
    });
  });

  it('cuenta los cuatro estados presentes a la vez (RN-DASH-03)', () => {
    expect(conteoPorEstado(['Terminado', 'Terminado', 'Atrasado', 'En riesgo', 'En plazo'])).toEqual({
      Terminado: 2,
      Atrasado: 1,
      'En riesgo': 1,
      'En plazo': 1,
    });
  });
});

describe('C-17 tiempoPromedioCiclo RN-DASH-02', () => {
  it('promedia los días de calendario de dos OPs (RN-DASH-02)', () => {
    expect(
      tiempoPromedioCiclo([
        { fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-11' },
        { fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-21' },
      ]),
    ).toBe(15);
  });

  it('devuelve null sin OPs en el rango (RN-DASH-02, RN-GLOBAL-03)', () => {
    expect(tiempoPromedioCiclo([])).toBeNull();
  });

  it('promedia incluyendo un ciclo de una sola OP (RN-DASH-02)', () => {
    expect(tiempoPromedioCiclo([{ fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-08' }])).toBe(7);
  });

  it('aporta cero con fechas inválidas sin lanzar excepción (RN-DASH-02, RN-GLOBAL-03)', () => {
    expect(
      tiempoPromedioCiclo([
        { fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-11' },
        { fechaIngreso: 'fecha', fechaEntrega: '2026-03-11' },
      ]),
    ).toBe(5);
  });
});

describe('C-17 calcularKpisGlobales RN-DASH-01/02/03', () => {
  it('suma horas canónicas y calcula eficiencia sobre varias OPs (RN-DASH-03, RN-GLOBAL-02)', () => {
    const kpis = calcularKpisGlobales({
      filas: [fila('70.00', '50.00', 'En plazo'), fila('50.00', '40.00', 'Atrasado')],
      ordenes: [
        { fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-11' },
        { fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-21' },
      ],
    });
    expect(kpis).toEqual({
      horasVendidasTotales: '120.00',
      horasRealesTotales: '90.00',
      eficienciaGlobal: '75.00',
      conteoPorEstado: { Terminado: 0, Atrasado: 1, 'En riesgo': 0, 'En plazo': 1 },
      tiempoPromedioCicloDias: 15,
    });
  });

  it('compone totales y eficiencia con las reglas canónicas de horas (RN-GLOBAL-02, RN-DASH-03)', () => {
    const filas = [fila('70.00', '50.00', 'En plazo'), fila('50.00', '40.00', 'Atrasado')];
    const horasVendidas = filas.map((f) => f.horasVendidas);
    const horasReales = filas.map((f) => f.horasReales);
    const kpis = calcularKpisGlobales({ filas, ordenes: [] });
    expect(kpis.horasVendidasTotales).toBe(calcularHorasVendidasTotales(horasVendidas));
    expect(kpis.horasRealesTotales).toBe(calcularHorasRealesTotales(horasReales));
    expect(kpis.eficienciaGlobal).toBe(
      calcularConsumoHoras(calcularHorasRealesTotales(horasReales), calcularHorasVendidasTotales(horasVendidas)),
    );
  });

  it('devuelve eficiencia null cuando las horas vendidas son cero (RN-DASH-03, RN-GLOBAL-03)', () => {
    const kpis = calcularKpisGlobales({
      filas: [fila('0.00', '5.00', 'Atrasado')],
      ordenes: [{ fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-06' }],
    });
    expect(kpis.horasVendidasTotales).toBe('0.00');
    expect(kpis.horasRealesTotales).toBe('5.00');
    expect(kpis.eficienciaGlobal).toBeNull();
    expect(kpis.tiempoPromedioCicloDias).toBe(5);
  });

  it('devuelve KPIs en cero y ciclo null para una cartera vacía (RN-DASH-03, RN-GLOBAL-03)', () => {
    expect(calcularKpisGlobales({ filas: [], ordenes: [] })).toEqual({
      horasVendidasTotales: '0.00',
      horasRealesTotales: '0.00',
      eficienciaGlobal: null,
      conteoPorEstado: { Terminado: 0, Atrasado: 0, 'En riesgo': 0, 'En plazo': 0 },
      tiempoPromedioCicloDias: null,
    });
  });
});
