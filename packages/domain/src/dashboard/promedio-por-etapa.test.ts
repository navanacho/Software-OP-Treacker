import { describe, expect, it } from 'vitest';
import type { FilaComparativaPorEtapa } from '../horas/comparativa.ts';
import { comparativaPorEtapa } from '../horas/comparativa.ts';
import { promedioPorEtapa } from './promedio-por-etapa.ts';

const sinEtapa = (nombreEtapa: string, horasVendidas: string, horasReales: string): FilaComparativaPorEtapa => ({
  etapaId: null,
  nombreEtapa,
  horasVendidas,
  horasReales,
  desvioHoras: '0.00',
  porcentajeConsumo: null,
  alertaDesvio: false,
});

describe('C-17 promedioPorEtapa RN-DASH-03', () => {
  it('agrupa la misma etapa de dos OPs y promedia por OP (RN-DASH-03, RN-GLOBAL-02)', () => {
    const opUno = comparativaPorEtapa({
      etapas: [{ id: 'a1', nombre: 'Soldadura', horasVendidas: '12.00' }],
      partes: [{ etapaId: 'a1', horas: '10.00' }],
      avance: 50,
    });
    const opDos = comparativaPorEtapa({
      etapas: [{ id: 'b1', nombre: 'Soldadura', horasVendidas: '24.00' }],
      partes: [{ etapaId: 'b1', horas: '20.00' }],
      avance: 50,
    });
    expect(promedioPorEtapa([...opUno, ...opDos])).toEqual([
      {
        nombreEtapa: 'Soldadura',
        horasVendidasTotales: '36.00',
        horasRealesTotales: '30.00',
        cantidadOps: 2,
        horasVendidasPromedio: '18.00',
        horasRealesPromedio: '15.00',
      },
    ]);
  });

  it('preserva el bucket Sin etapa con sus totales y promedio (RN-DASH-03)', () => {
    const filas = comparativaPorEtapa({
      etapas: [{ id: 'e1', nombre: 'Corte', horasVendidas: '10.00' }],
      partes: [
        { etapaId: 'e1', horas: '8.00' },
        { etapaId: null, horas: '1.25' },
      ],
      avance: 10,
    });
    const resultado = promedioPorEtapa(filas);
    const bucket = resultado.find((fila) => fila.nombreEtapa === 'Sin etapa');
    expect(bucket).toEqual({
      nombreEtapa: 'Sin etapa',
      horasVendidasTotales: '0.00',
      horasRealesTotales: '1.25',
      cantidadOps: 1,
      horasVendidasPromedio: '0.00',
      horasRealesPromedio: '1.25',
    });
  });

  it('una etapa en una sola OP tiene promedio igual a sus totales (RN-DASH-03)', () => {
    const filas = comparativaPorEtapa({
      etapas: [{ id: 'p1', nombre: 'Pintura', horasVendidas: '7.00' }],
      partes: [{ etapaId: 'p1', horas: '5.00' }],
      avance: 100,
    });
    expect(promedioPorEtapa(filas)).toEqual([
      {
        nombreEtapa: 'Pintura',
        horasVendidasTotales: '7.00',
        horasRealesTotales: '5.00',
        cantidadOps: 1,
        horasVendidasPromedio: '7.00',
        horasRealesPromedio: '5.00',
      },
    ]);
  });

  it('una OP sin etapas ni partes no genera una fila artificial (RN-GLOBAL-03)', () => {
    const vacia = comparativaPorEtapa({ etapas: [], partes: [], avance: 0 });
    const conCorte = comparativaPorEtapa({
      etapas: [{ id: 'c1', nombre: 'Corte', horasVendidas: '4.00' }],
      partes: [{ etapaId: 'c1', horas: '3.00' }],
      avance: 0,
    });
    expect(vacia).toEqual([]);
    expect(promedioPorEtapa([...vacia, ...conCorte]).map((fila) => fila.nombreEtapa)).toEqual(['Corte']);
  });

  it('una cartera vacía devuelve una colección vacía (RN-GLOBAL-03)', () => {
    expect(promedioPorEtapa([])).toEqual([]);
  });

  it('mantiene un orden estable por primera aparición y normaliza el nombre (RN-DASH-03)', () => {
    const filas = [
      sinEtapa('Soldadura', '10.00', '10.00'),
      sinEtapa('corte', '4.00', '4.00'),
      sinEtapa(' soldadura ', '2.00', '2.00'),
    ];
    expect(promedioPorEtapa(filas).map((fila) => [fila.nombreEtapa, fila.cantidadOps])).toEqual([
      ['Soldadura', 2],
      ['corte', 1],
    ]);
  });
});
