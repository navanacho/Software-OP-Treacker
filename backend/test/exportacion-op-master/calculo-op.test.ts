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
  PIEZA_COMPARTIDAS_OP,
  PIEZA_HOJA_OP,
  piezasDe,
  xmlPieza,
} from './soporte';

const PIEZA_CALCCHAIN_OP = 'xl/calcChain.xml';
const temporal = crearTemporal();
afterAll(() => limpiarTemporal(temporal));

function referenciasConFormula(xml: string): Set<string> {
  return new Set(
    [...mapaCeldas(xml)]
      .filter(([, contenido]) => /<f(?:\s[^>]*)?(?:\/>|>)/.test(contenido))
      .map(([referencia]) => referencia),
  );
}

function referenciasCalcChain(xml: string): string[] {
  return [...xml.matchAll(/<c r="([^"]+)"[^>]*\/>/g)].map((coincidencia) => coincidencia[1] ?? '');
}

function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : '';
}

function verificarSalida(
  salida: Buffer,
  canonico: Buffer,
  planoEsperado: string,
  horasPrimerasEtapas: readonly [string, string] = ['3.00', '5.00'],
): void {
  const hoja = xmlPieza(salida, PIEZA_HOJA_OP);
  const original = xmlPieza(canonico, PIEZA_HOJA_OP);
  const conFormula = referenciasConFormula(hoja);
  const refsCalc = referenciasCalcChain(xmlPieza(salida, PIEZA_CALCCHAIN_OP));

  for (const referencia of refsCalc) {
    expect(conFormula.has(referencia), `calcChain huérfana: ${referencia}`).toBe(true);
  }

  for (const referencia of ['D10', 'D11', 'Q17', 'Q18']) {
    expect(celda(hoja, referencia), referencia).not.toContain('<f');
  }
  expect(celda(hoja, 'D10')).toContain('<is><t>ACME S.A.</t></is>');
  expect(celda(hoja, 'D11')).toContain('<is><t>Bomba a embolo J-30 SIAM</t></is>');
  expect(celda(hoja, 'Q17')).toContain(`<v>${horasPrimerasEtapas[0]}</v>`);
  expect(celda(hoja, 'Q18')).toContain(`<v>${horasPrimerasEtapas[1]}</v>`);

  for (const referencia of ['D7', 'D10', 'D11', 'O10']) {
    expect(celda(hoja, referencia), referencia).toContain('t="inlineStr"');
    expect(celda(hoja, referencia), referencia).toContain('<is><t>');
  }

  for (let fila = 19; fila <= 26; fila += 1) {
    const referencia = `Q${fila}`;
    expect(celda(hoja, referencia), referencia).not.toContain('<f');
    expect(celda(hoja, referencia), referencia).toContain('<v>');
  }

  expect(celda(hoja, 'O7')).toBe(
    `<c r="O7" s="73" t="inlineStr"><is><t>${planoEsperado}</t></is></c>`,
  );
  for (const fila of [7, 8]) {
    for (const columna of ['J', 'K', 'L', 'M', 'N']) {
      const referencia = `${columna}${fila}`;
      expect(celda(hoja, referencia), referencia).toBe(celda(original, referencia));
    }
  }

  expect(datosPieza(salida, PIEZA_COMPARTIDAS_OP).equals(datosPieza(canonico, PIEZA_COMPARTIDAS_OP))).toBe(true);

  const originales = piezasDe(canonico);
  const resultantes = piezasDe(salida);
  expect(originales).toHaveLength(18);
  expect(resultantes).toHaveLength(18);
  const protegidas = originales.filter(
    (pieza) => pieza.nombre !== PIEZA_HOJA_OP && pieza.nombre !== PIEZA_CALCCHAIN_OP,
  );
  expect(protegidas).toHaveLength(16);
  for (const pieza of protegidas) {
    const equivalente = resultantes.find((entrada) => entrada.nombre === pieza.nombre);
    expect(equivalente, pieza.nombre).toBeDefined();
    expect(equivalente?.datos.equals(pieza.datos), pieza.nombre).toBe(true);
  }
}

function entradaCompleta() {
  const materiales = Array.from({ length: 16 }, (_, indice) => ({
    tipo: 'MP' as const,
    descripcion: `Material ${indice + 1}`,
    cantidad: '1.0000',
    unidad: 'kg',
    costoUnitarioCotizado: '10.0000',
    costoUnitarioReal: null,
  }));
  const comparativa = Array.from({ length: 10 }, (_, indice) => ({
    etapaId: `e${indice + 1}`,
    nombreEtapa: `Etapa ${indice + 1}`,
    horasVendidas: '1.00',
    horasReales: '1.00',
    desvioHoras: '0.00',
    porcentajeConsumo: '100.00',
    alertaDesvio: false,
  }));
  return entradaOperativa({ materiales, comparativa, codigoPlano: null });
}

describe('C-15 fix OOXML: sincronización de cálculo en la variante op', () => {
  it('sincroniza calcChain y shared formulas sin tocar piezas protegidas', () => {
    const canonico = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));
    const salida = generarOp(canonico, mapa, 'PL-2026-045');

    verificarSalida(salida, canonico, 'ID Plano: PL-2026-045');
  });

  it('soporta 10 etapas y 16 materiales con plano nulo y rechaza calcChain huérfana inyectada', () => {
    const canonico = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaCompleta()));
    const salida = generarOp(canonico, mapa, null);

    verificarSalida(salida, canonico, 'ID Plano: S/P', ['1.00', '1.00']);

    const conEntrada = mutarPieza(canonico, PIEZA_CALCCHAIN_OP, (datos) =>
      Buffer.from(
        datos.toString('utf8').replace('</calcChain>', '<c r="D10" i="2"/></calcChain>'),
        'utf8',
      ),
    );
    let mensaje = '';
    try {
      generarOp(conEntrada, mapa, null, canonico);
    } catch (error: unknown) {
      mensaje = mensajeDe(error);
    }
    expect(mensaje).toContain(PIEZA_CALCCHAIN_OP);
    expect(mensaje).toContain('D10');
    expect(mensaje).toContain('sin <f>');
  });

  it('triangula: nombra la referencia huérfana aunque la entrada de calcChain use cierre explícito', () => {
    const canonico = copiaTemporal(temporal);
    const conEntrada = mutarPieza(canonico, PIEZA_CALCCHAIN_OP, (datos) =>
      Buffer.from(
        datos.toString('utf8').replace('</calcChain>', '<c r="D10" i="2"></c></calcChain>'),
        'utf8',
      ),
    );
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    let mensaje = '';
    try {
      generarOp(conEntrada, mapa, 'PL-2026-045', canonico);
    } catch (error: unknown) {
      mensaje = mensajeDe(error);
    }
    expect(mensaje).toContain(PIEZA_CALCCHAIN_OP);
    expect(mensaje).toContain('D10');
    expect(mensaje).toContain('sin <f>');
  });

  it('triangula: rechaza un grupo shared sin maestro si se elimina Q31 de la entrada', () => {
    const canonico = copiaTemporal(temporal);
    const sinMaestro = mutarPieza(canonico, PIEZA_HOJA_OP, (datos) => {
      const xml = datos.toString('utf8');
      const maestro = celda(xml, 'Q31');
      return Buffer.from(
        xml.replace(maestro, maestro.replace(/<f[^>]*>[\s\S]*?<\/f>/, '')),
        'utf8',
      );
    });
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    let mensaje = '';
    try {
      generarOp(sinMaestro, mapa, 'PL-2026-045', canonico);
    } catch (error: unknown) {
      mensaje = mensajeDe(error);
    }
    expect(mensaje).toContain(PIEZA_HOJA_OP);
    expect(mensaje).toContain('Q32');
    expect(mensaje).toContain('sin maestro');
  });
});
