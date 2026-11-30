import { describe, expect, it } from 'vitest';
import { comparativaPorEtapa } from '../horas/comparativa.ts';
import {
  construirModeloPlanilla,
  esModeloCompartido,
  type EntradaModeloPlanilla,
} from './modelo.ts';

const comparativa = comparativaPorEtapa({
  etapas: [{ id: 'e-1', nombre: 'Corte', horasVendidas: '10.00' }],
  partes: [{ etapaId: 'e-1', horas: '8.00' }],
  avance: 0,
});

function entradaOperativa(): EntradaModeloPlanilla {
  return {
    cliente: 'ACME',
    numeroOp: '1871',
    materiales: [
      {
        tipo: 'MP',
        descripcion: 'Acero',
        cantidad: '2.0000',
        unidad: 'kg',
        costoUnitarioCotizado: '9.00',
        costoUnitarioReal: '10.50',
      },
    ],
    horasVendidas: '10.00',
    horasReales: '8.00',
    valorHora: '12.50',
    montoVendido: '500.00',
    comparativa,
    incluirMargenes: false,
    codigoPlano: 'PL-2026-045',
    descripcionPieza: 'Bomba a embolo J-30 SIAM',
    fechaEntrega: '2026-12-15',
  };
}

describe('C-15/2 modelo operativo compartido', () => {
  it('2.1 exige datos operativos y ruta de etapas derivada de la comparativa del dominio', () => {
    const modelo = construirModeloPlanilla(entradaOperativa());
    expect(modelo.variante).toBe('operativa');
    expect(modelo).toMatchObject({
      codigoPlano: 'PL-2026-045',
      descripcionPieza: 'Bomba a embolo J-30 SIAM',
      fechaEntrega: '2026-12-15',
      comparativa,
    });
    if (modelo.variante !== 'operativa') return;
    expect(modelo.rutaEtapas).toEqual([
      { nombreEtapa: 'Corte', horasVendidas: '10.00', horasReales: '8.00' },
    ]);
  });

  it('2.2 el guardián rechaza la clave heredada codigo_plano y acepta el dato semántico codigoPlano', () => {
    const modelo = construirModeloPlanilla(entradaOperativa());
    expect(esModeloCompartido(modelo)).toBe(true);
    expect(esModeloCompartido({ ...modelo, codigo_plano: 'ID-1' })).toBe(false);
  });

  it('2.4 TRIANGULA el guardián rechaza coordenadas genéricas, no una lista fija', () => {
    const modelo = construirModeloPlanilla(entradaOperativa());
    expect(esModeloCompartido({ ...modelo, Z99: 'sin fuente' })).toBe(false);
    expect(esModeloCompartido({ ...modelo, AA12: 'sin fuente' })).toBe(false);
    expect(esModeloCompartido({ ...modelo, O7: 'sin fuente' })).toBe(false);
    expect(esModeloCompartido({ ...modelo, J7: 'sin fuente' })).toBe(false);
    expect(esModeloCompartido({ ...modelo, D10: 'sin fuente' })).toBe(false);
  });

  it('2.4 TRIANGULA un plano ausente sigue siendo un modelo operativo válido', () => {
    const modelo = construirModeloPlanilla({ ...entradaOperativa(), codigoPlano: null });
    expect(modelo).toMatchObject({ codigoPlano: null });
    expect(esModeloCompartido(modelo)).toBe(true);
  });

  it('2.4 TRIANGULA el guardián rechaza costos y margen en la variante operativa', () => {
    const modelo = construirModeloPlanilla(entradaOperativa());
    expect(
      esModeloCompartido({
        ...modelo,
        costos: {
          costoMaterialesCotizado: '18.00',
          costoMaterialesReal: '21.00',
        },
      }),
    ).toBe(false);
    expect(esModeloCompartido({ ...modelo, margenReal: '1.00' })).toBe(false);
  });

  it('2.4 TRIANGULA la variante costeo existente conserva su contrato', () => {
    const modelo = construirModeloPlanilla({ ...entradaOperativa(), incluirMargenes: true });
    expect(modelo.variante).toBe('costeo');
    expect(esModeloCompartido(modelo)).toBe(true);
  });

  it('2.5 REFACTOR reutiliza comparativaPorEtapa como única fuente de la ruta de etapas', () => {
    const comparativaDosEtapas = comparativaPorEtapa({
      etapas: [
        { id: 'e-1', nombre: 'Corte', horasVendidas: '10.00' },
        { id: 'e-2', nombre: 'Pintura', horasVendidas: '4.00' },
      ],
      partes: [
        { etapaId: 'e-1', horas: '8.00' },
        { etapaId: 'e-2', horas: '5.00' },
      ],
      avance: 0,
    });
    const modelo = construirModeloPlanilla({
      ...entradaOperativa(),
      comparativa: comparativaDosEtapas,
    });
    if (modelo.variante !== 'operativa') return;
    expect(modelo.rutaEtapas).toEqual(
      comparativaDosEtapas.map(({ nombreEtapa, horasVendidas, horasReales }) => ({
        nombreEtapa,
        horasVendidas,
        horasReales,
      })),
    );
  });
});
