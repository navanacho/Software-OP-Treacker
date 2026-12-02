import { describe, expect, it } from 'vitest';
import type { FilaDesvioOp } from './fila-desvio.ts';
import type { ClaveOrdenDesvio } from './ordenar-filas.ts';
import { ordenarFilasDesvio } from './ordenar-filas.ts';

const fila = (cambios: Partial<FilaDesvioOp>): FilaDesvioOp => ({
  numeroOp: 'OT-1',
  codigoPlano: null,
  cliente: null,
  estado: 'En plazo',
  horasVendidas: '0.00',
  horasReales: '0.00',
  desvioHoras: '0.00',
  desvioPorcentaje: null,
  margenNeto: '0.00',
  ...cambios,
});

const COLUMNAS: readonly ClaveOrdenDesvio[] = [
  'numeroOp',
  'codigoPlano',
  'cliente',
  'estado',
  'horasVendidas',
  'horasReales',
  'desvioHoras',
  'desvioPorcentaje',
  'margenNeto',
];

describe('C-17 ordenarFilasDesvio RN-DASH-01', () => {
  it('ordena por numeroOp ascendente como comportamiento por defecto (RN-DASH-01)', () => {
    const filas = [fila({ numeroOp: 'OT-3' }), fila({ numeroOp: 'OT-1' }), fila({ numeroOp: 'OT-2' })];
    expect(ordenarFilasDesvio(filas).map((f) => f.numeroOp)).toEqual(['OT-1', 'OT-2', 'OT-3']);
  });

  it('ordena horas reales como decimal exacto y no lexicográfico (RN-DASH-01)', () => {
    const filas = [
      fila({ numeroOp: 'OT-1', horasReales: '9.00' }),
      fila({ numeroOp: 'OT-2', horasReales: '100.00' }),
      fila({ numeroOp: 'OT-3', horasReales: '10.00' }),
    ];
    expect(ordenarFilasDesvio(filas, 'horasReales', 'desc').map((f) => f.horasReales)).toEqual([
      '100.00',
      '10.00',
      '9.00',
    ]);
    expect(ordenarFilasDesvio(filas, 'horasReales', 'asc').map((f) => f.horasReales)).toEqual([
      '9.00',
      '10.00',
      '100.00',
    ]);
  });

  it('usa numeroOp ascendente como desempate estable en ambos sentidos (RN-DASH-01)', () => {
    const filas = [fila({ numeroOp: 'OT-9', horasReales: '10.00' }), fila({ numeroOp: 'OT-2', horasReales: '10.00' })];
    expect(ordenarFilasDesvio(filas, 'horasReales', 'desc').map((f) => f.numeroOp)).toEqual(['OT-2', 'OT-9']);
    expect(ordenarFilasDesvio(filas, 'horasReales', 'asc').map((f) => f.numeroOp)).toEqual(['OT-2', 'OT-9']);
  });

  it('ordena cliente de forma estable dejando los null al final (RN-DASH-01)', () => {
    const filas = [
      fila({ numeroOp: 'OT-1', cliente: 'Zeta' }),
      fila({ numeroOp: 'OT-2', cliente: null }),
      fila({ numeroOp: 'OT-3', cliente: 'Alfa' }),
    ];
    const asc = ordenarFilasDesvio(filas, 'cliente', 'asc');
    expect(asc.map((f) => f.cliente)).toEqual(['Alfa', 'Zeta', null]);
    const desc = ordenarFilasDesvio(filas, 'cliente', 'desc');
    expect(desc.map((f) => f.cliente)).toEqual(['Zeta', 'Alfa', null]);
  });

  it('deja codigoPlano y desvioPorcentaje nulos al final (RN-DASH-01)', () => {
    const filas = [
      fila({ numeroOp: 'OT-1', codigoPlano: 'PL-B', desvioPorcentaje: '10.00' }),
      fila({ numeroOp: 'OT-2', codigoPlano: null, desvioPorcentaje: null }),
      fila({ numeroOp: 'OT-3', codigoPlano: 'PL-A', desvioPorcentaje: '-25.00' }),
    ];
    expect(ordenarFilasDesvio(filas, 'codigoPlano', 'asc').map((f) => f.codigoPlano)).toEqual(['PL-A', 'PL-B', null]);
    expect(ordenarFilasDesvio(filas, 'desvioPorcentaje', 'asc').map((f) => f.desvioPorcentaje)).toEqual([
      '-25.00',
      '10.00',
      null,
    ]);
  });

  it('ordena desvioHoras, margenNeto, estado y numeroOp en ambos sentidos (RN-DASH-01)', () => {
    const filas = [
      fila({ numeroOp: 'OT-1', estado: 'En plazo', desvioHoras: '9.00', margenNeto: '100.0000' }),
      fila({ numeroOp: 'OT-3', estado: 'Terminado', desvioHoras: '100.00', margenNeto: '300.0000' }),
      fila({ numeroOp: 'OT-2', estado: 'Atrasado', desvioHoras: '10.00', margenNeto: '200.0000' }),
    ];
    expect(ordenarFilasDesvio(filas, 'desvioHoras', 'asc').map((f) => f.desvioHoras)).toEqual(['9.00', '10.00', '100.00']);
    expect(ordenarFilasDesvio(filas, 'margenNeto', 'desc').map((f) => f.margenNeto)).toEqual([
      '300.0000',
      '200.0000',
      '100.0000',
    ]);
    expect(ordenarFilasDesvio(filas, 'estado', 'asc').map((f) => f.estado)).toEqual([
      'Atrasado',
      'En plazo',
      'Terminado',
    ]);
    expect(ordenarFilasDesvio(filas, 'numeroOp', 'desc').map((f) => f.numeroOp)).toEqual(['OT-3', 'OT-2', 'OT-1']);
  });

  it('devuelve una colección vacía sin lanzar excepción (RN-DASH-01, RN-GLOBAL-03)', () => {
    expect(ordenarFilasDesvio([], 'horasReales', 'desc')).toEqual([]);
  });

  it('no muta la colección original y devuelve una nueva (RN-DASH-01)', () => {
    const filas = [fila({ numeroOp: 'OT-2' }), fila({ numeroOp: 'OT-1' })];
    const ordenadas = ordenarFilasDesvio(filas);
    expect(ordenadas).not.toBe(filas);
    expect(filas.map((f) => f.numeroOp)).toEqual(['OT-2', 'OT-1']);
    expect(ordenadas.map((f) => f.numeroOp)).toEqual(['OT-1', 'OT-2']);
  });

  it.each(COLUMNAS)('ordena la columna %s en asc y desc de forma reversible (RN-DASH-01)', (columna) => {
    const filas = [
      fila({ numeroOp: 'OT-1', codigoPlano: 'A', cliente: 'Alfa', estado: 'En plazo', horasVendidas: '1.00', horasReales: '1.00', desvioHoras: '1.00', desvioPorcentaje: '1.00', margenNeto: '1.00' }),
      fila({ numeroOp: 'OT-2', codigoPlano: 'B', cliente: 'Beta', estado: 'En riesgo', horasVendidas: '2.00', horasReales: '2.00', desvioHoras: '2.00', desvioPorcentaje: '2.00', margenNeto: '2.00' }),
      fila({ numeroOp: 'OT-3', codigoPlano: 'C', cliente: 'Gamma', estado: 'Terminado', horasVendidas: '3.00', horasReales: '3.00', desvioHoras: '3.00', desvioPorcentaje: '3.00', margenNeto: '3.00' }),
    ];
    const ascendente = ordenarFilasDesvio(filas, columna, 'asc').map((f) => f[columna]);
    const descendente = ordenarFilasDesvio(filas, columna, 'desc').map((f) => f[columna]);
    expect(descendente).toEqual([...ascendente].reverse());
  });
});
