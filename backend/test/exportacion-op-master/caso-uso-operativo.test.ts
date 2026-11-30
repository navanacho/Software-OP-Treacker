import {
  calcularAvance,
  comparativaPorEtapa,
  construirModeloPlanilla,
  derivarRutaEtapas,
  esModeloCompartido,
  type EntradaModeloPlanilla,
} from '@velco/domain';
import { describe, expect, it } from 'vitest';
import { exportOp } from '../../src/features/exportacion/application/exportOp.ts';
import { esModeloCompartido as guardianBackend } from '../../src/features/exportacion/excel/mapeo.ts';
import type { DependenciasApi } from '../../src/shared/dependencias.ts';
import {
  crearCliente,
  crearConfiguracion,
  crearDependenciasFalsas,
  crearEtapas,
  crearOrden,
  crearRegistroHora,
} from '../tablero-read-api/fixtures.ts';

const OP_ID = 'op-operativa-1';
const ETAPAS = crearEtapas(['Corte', 'Soldadura'], OP_ID);
const HORAS = [
  crearRegistroHora({ ordenId: OP_ID, etapaId: `${OP_ID}-etapa-1`, horas: '2.50' }),
];
const COMPARATIVA = comparativaPorEtapa({
  etapas: ETAPAS.map(({ id, nombre, horasVendidas }) => ({ id, nombre, horasVendidas })),
  partes: HORAS.map(({ etapaId, horas }) => ({ etapaId, horas })),
  avance: calcularAvance(ETAPAS),
});

interface DatosOp {
  readonly codigoPlano: string | null;
  readonly descripcionPieza: string;
  readonly fechaEntrega: string;
  readonly nombreCliente: string;
}

const DATOS_BASE: DatosOp = {
  codigoPlano: 'PL-2026-045',
  descripcionPieza: 'Bomba a embolo J-30 SIAM',
  fechaEntrega: '2026-12-15',
  nombreCliente: 'ACME S.A.',
};

function dependenciasPara(datos: DatosOp = DATOS_BASE): DependenciasApi {
  const falso = crearDependenciasFalsas({
    ops: [
      crearOrden({
        id: OP_ID,
        clienteId: 'cli-1',
        numeroOp: 'OT-1001',
        montoVendido: '1000.00',
        codigoPlano: datos.codigoPlano,
        descripcionPieza: datos.descripcionPieza,
        fechaEntrega: datos.fechaEntrega,
      }),
    ],
    etapas: ETAPAS,
    horas: HORAS,
    clientes: [crearCliente({ id: 'cli-1', nombre: datos.nombreCliente })],
    configuracion: crearConfiguracion({ valorHoraEstandar: '32.8250' }),
  });
  return falso.dependencias;
}

function entradaEsperada(
  datos: DatosOp = DATOS_BASE,
  incluirMargenes = false,
): EntradaModeloPlanilla {
  return {
    cliente: datos.nombreCliente,
    numeroOp: 'OT-1001',
    materiales: [],
    horasVendidas: '4.00',
    horasReales: '2.50',
    valorHora: '32.8250',
    montoVendido: '1000.00',
    comparativa: COMPARATIVA,
    incluirMargenes,
    codigoPlano: datos.codigoPlano,
    descripcionPieza: datos.descripcionPieza,
    fechaEntrega: datos.fechaEntrega,
  };
}

describe('C-15/4 caso de uso exportOp en variante operativa', () => {
  it('4.3 pasa a construirModeloPlanilla el plano, la pieza y la fecha reales de la OP', async () => {
    const modelo = await exportOp(dependenciasPara(), OP_ID, { incluirMargenes: false });

    expect(modelo).toEqual(construirModeloPlanilla(entradaEsperada()));
    if (modelo?.variante !== 'operativa') throw new Error('se esperaba la variante operativa');
    expect(modelo.codigoPlano).toBe('PL-2026-045');
    expect(modelo.descripcionPieza).toBe('Bomba a embolo J-30 SIAM');
    expect(modelo.fechaEntrega).toBe('2026-12-15');
    expect(modelo.rutaEtapas).toEqual(derivarRutaEtapas(COMPARATIVA));
    expect(modelo).not.toHaveProperty('costos');
    expect(modelo).not.toHaveProperty('margenReal');
    expect(esModeloCompartido(modelo)).toBe(true);
  });

  it('4.3 TRANS con plano null y otra pieza/fecha conserva los datos sin inventar S/P en el modelo', async () => {
    const datos: DatosOp = {
      codigoPlano: null,
      descripcionPieza: 'Eje de transmision',
      fechaEntrega: '2027-01-31',
      nombreCliente: 'Beta Ltda.',
    };
    const modelo = await exportOp(dependenciasPara(datos), OP_ID, { incluirMargenes: false });

    expect(modelo).toEqual(construirModeloPlanilla(entradaEsperada(datos)));
    if (modelo?.variante !== 'operativa') throw new Error('se esperaba la variante operativa');
    expect(modelo.codigoPlano).toBeNull();
    expect(modelo.descripcionPieza).toBe('Eje de transmision');
    expect(modelo.fechaEntrega).toBe('2027-01-31');
    expect(modelo.cliente).toBe('Beta Ltda.');
    expect(esModeloCompartido(modelo)).toBe(true);
  });

  it('4.4 REFACTOR el guardián de backend delega en el único guardián normativo del dominio', async () => {
    const modelo = await exportOp(dependenciasPara(), OP_ID, { incluirMargenes: false });
    if (modelo === null) throw new Error('se esperaba un modelo operativo');

    expect(guardianBackend).toBe(esModeloCompartido);
    expect(guardianBackend(modelo)).toBe(true);
    for (const clave of ['codigo_plano', 'O7', 'J7', 'D10', 'Z99', 'AA12']) {
      expect(guardianBackend({ ...modelo, [clave]: 'sin fuente' })).toBe(false);
    }
    expect(guardianBackend({ ...modelo, costos: { costoMaterialesCotizado: '1.00', costoMaterialesReal: '1.00' } })).toBe(false);
  });

  it('4.3 TRANS la variante de costeo no incorpora campos operativos', async () => {
    const modelo = await exportOp(dependenciasPara(), OP_ID, { incluirMargenes: true });

    expect(modelo).toEqual(construirModeloPlanilla(entradaEsperada(DATOS_BASE, true)));
    expect(modelo?.variante).toBe('costeo');
    expect(modelo).not.toHaveProperty('codigoPlano');
    expect(modelo).not.toHaveProperty('descripcionPieza');
    expect(modelo).not.toHaveProperty('fechaEntrega');
    expect(modelo).not.toHaveProperty('rutaEtapas');
  });
});
