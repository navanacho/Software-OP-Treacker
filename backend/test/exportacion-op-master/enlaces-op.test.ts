import { afterAll, describe, expect, it } from 'vitest';
import { construirModeloPlanilla } from '@velco/domain';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo';
import { generarOp } from '../../src/features/exportacion/excel/op';
import { mapaCeldas } from '../../src/features/exportacion/excel/xml';
import {
  celda,
  copiaTemporal,
  crearTemporal,
  datosPieza,
  entradaOperativa,
  limpiarTemporal,
  mutarPieza,
  piezasDe,
  xmlPieza,
  PIEZA_ENLACE_OP,
  PIEZA_HOJA_OP,
  PIEZA_IMPRESION_OP,
} from './soporte';

const temporal = crearTemporal();
afterAll(() => limpiarTemporal(temporal));

function conteoEnlaces(datos: Buffer): number {
  return (datos.toString('utf8').match(/\[1\]/g) ?? []).length;
}

describe('C-15/3 neutralización de [1] en OP', () => {
  it('3.9 D10 y D11 quedan sin fórmula externa y ninguna pieza agrega [1]', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));
    const salida = generarOp(original, mapa, 'PL-2026-045');
    const hoja = xmlPieza(salida, PIEZA_HOJA_OP);

    for (const referencia of ['D10', 'D11']) {
      expect(celda(hoja, referencia)).not.toContain('<f');
      expect(celda(hoja, referencia)).not.toContain('[1]');
      expect(celda(hoja, referencia)).toContain('t="inlineStr"');
      expect(celda(hoja, referencia)).toContain('<is><t>');
    }

    const originales = new Map(piezasDe(original).map((pieza) => [pieza.nombre, conteoEnlaces(pieza.datos)]));
    let enHoja = 0;
    for (const pieza of piezasDe(salida)) {
      const permitido = originales.get(pieza.nombre) ?? 0;
      const obtenido = conteoEnlaces(pieza.datos);
      expect(obtenido, pieza.nombre).toBeLessThanOrEqual(permitido);
      if (pieza.nombre === PIEZA_HOJA_OP) enHoja = obtenido;
    }
    expect(enHoja).toBe(0);
    expect(mapaCeldas(hoja).get('D10')).not.toContain('[1]');
  });

  it('byte-a-byte: externalLink1.xml y printerSettings1.bin salen idénticos a la plantilla oficial', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));
    const salida = generarOp(original, mapa, 'PL-2026-045');

    for (const pieza of [PIEZA_ENLACE_OP, PIEZA_IMPRESION_OP]) {
      expect(datosPieza(salida, pieza).equals(datosPieza(original, pieza)), pieza).toBe(true);
    }
  });

  it('control negativo: regenerar esas piezas rompe la igualdad byte a byte', () => {
    const original = copiaTemporal(temporal);
    const regenerado = mutarPieza(original, PIEZA_ENLACE_OP, (datos) =>
      Buffer.from(datos.toString('utf8').replace('<externalLink', '<externalLink regenerado="1"'), 'utf8'),
    );

    expect(
      datosPieza(regenerado, PIEZA_ENLACE_OP).equals(datosPieza(original, PIEZA_ENLACE_OP)),
    ).toBe(false);
  });

  it('3.9 rechaza un valor con [1] antes de devolver Buffer', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ cliente: 'ACME [1]' })),
    );

    expect(() => generarOp(original, mapa, 'PL-2026-045')).toThrow(
      'enlace_externo_no_autorizado',
    );
  });

  it('3.9 rechaza también un código de plano con [1]', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ codigoPlano: 'PL [1]' })),
    );

    expect(() => generarOp(original, mapa, 'PL [1]')).toThrow('enlace_externo_no_autorizado');
  });
});
