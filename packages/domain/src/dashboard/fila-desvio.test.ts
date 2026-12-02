import { describe, expect, it } from 'vitest';
import { calcularDesvioHoras } from '../horas/reglas.ts';
import { costoMaterialReal, margenReal } from '../margen/reglas.ts';
import { CONTEXTO, crearEtapa, crearOrden } from '../testing/fixtures.ts';
import { filaDesvioOp } from './fila-desvio.ts';

const contexto = { ...CONTEXTO, clienteNombre: 'Bodega Los Andes', valorHoraEstandar: '10.00' };

describe('C-17 filaDesvioOp RN-DASH-03', () => {
  it('arma la fila con ahorro de horas y margen neto de la tasa inyectada (RN-DASH-03, RN-GLOBAL-02)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ codigoPlano: 'PL-2026-045', montoVendido: '1400.00', fechaEntrega: '2026-03-20' }),
      etapas: [crearEtapa({ id: 'e1', horasVendidas: '100.00', completada: false })],
      partesHoras: ['90.00'],
      materiales: [],
      contexto,
    });
    expect(fila).toEqual({
      numeroOp: 'OT-1041',
      codigoPlano: 'PL-2026-045',
      cliente: 'Bodega Los Andes',
      estado: 'En plazo',
      horasVendidas: '100.00',
      horasReales: '90.00',
      desvioHoras: '10.00',
      desvioPorcentaje: '10.00',
      margenNeto: '500.00',
    });
  });

  it('usa calcularDesvioHoras y margenReal canónicos sin reimplementar fórmulas (RN-GLOBAL-02, RN-DASH-03)', () => {
    const orden = crearOrden({ montoVendido: '1400.00', fechaEntrega: '2026-03-20' });
    const horasVendidas = '100.00';
    const horasReales = '90.00';
    const fila = filaDesvioOp({
      orden,
      etapas: [crearEtapa({ id: 'e1', horasVendidas, completada: false })],
      partesHoras: [horasReales],
      materiales: [],
      contexto,
    });
    expect(fila.desvioHoras).toBe(calcularDesvioHoras([horasVendidas], [horasReales]));
    expect(fila.margenNeto).toBe(
      margenReal({
        montoVendido: orden.montoVendido,
        horasRealesTotales: horasReales,
        costoMaterialesReal: costoMaterialReal([]),
        valorHoraEstandar: '10.00',
      }),
    );
    expect(fila.margenNeto).toBe('500.00');
  });

  it('reporta pérdida con desvío en horas y porcentaje negativos (RN-DASH-03)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ montoVendido: '1000.00', fechaEntrega: '2026-03-20' }),
      etapas: [crearEtapa({ id: 'e1', horasVendidas: '80.00' })],
      partesHoras: ['100.00'],
      materiales: [],
      contexto,
    });
    expect(fila.horasVendidas).toBe('80.00');
    expect(fila.horasReales).toBe('100.00');
    expect(fila.desvioHoras).toBe('-20.00');
    expect(fila.desvioPorcentaje).toBe('-25.00');
  });

  it('con horas vendidas cero deja el desvío porcentual en null sin dividir (RN-DASH-03, RN-GLOBAL-03)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ montoVendido: '200.00', fechaEntrega: '2026-03-20' }),
      etapas: [crearEtapa({ id: 'e1', horasVendidas: '0.00' })],
      partesHoras: ['5.00'],
      materiales: [],
      contexto,
    });
    expect(fila.desvioHoras).toBe('-5.00');
    expect(fila.desvioPorcentaje).toBeNull();
  });

  it('construye la fila de una OP sin etapas con avance cero y semáforo resuelto (RN-GLOBAL-03)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ fechaEntrega: '2026-03-20' }),
      etapas: [],
      partesHoras: [],
      materiales: [],
      contexto,
    });
    expect(fila.horasVendidas).toBe('0.00');
    expect(fila.horasReales).toBe('0.00');
    expect(fila.desvioPorcentaje).toBeNull();
    expect(fila.estado).toBe('En plazo');
  });

  it('deja codigoPlano y cliente en null cuando no existen (RN-GLOBAL-03)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ codigoPlano: null, fechaEntrega: '2026-03-20' }),
      etapas: [crearEtapa({ id: 'e1' })],
      partesHoras: [],
      materiales: [],
      contexto: { ...CONTEXTO, valorHoraEstandar: '10.00' },
    });
    expect(fila.codigoPlano).toBeNull();
    expect(fila.cliente).toBeNull();
  });

  it('calcula el margen con tasa global cero sin devolver null (RN-DASH-03)', () => {
    const fila = filaDesvioOp({
      orden: crearOrden({ montoVendido: '1400.00', fechaEntrega: '2026-03-20' }),
      etapas: [crearEtapa({ id: 'e1', horasVendidas: '100.00' })],
      partesHoras: ['90.00'],
      materiales: [],
      contexto: { ...CONTEXTO, valorHoraEstandar: '0.00' },
    });
    expect(fila.margenNeto).toBe('1400.00');
  });
});
