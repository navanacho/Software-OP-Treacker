import { afterAll, describe, expect, it } from 'vitest';
import { construirModeloPlanilla, type EntradaModeloPlanilla } from '@velco/domain';
import { parchearPlantilla } from '../../src/features/exportacion/excel/patcher';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo';
import { generarOp, validarLimitesOp } from '../../src/features/exportacion/excel/op';
import { mapaCeldas } from '../../src/features/exportacion/excel/xml';
import { hashDatos } from '../../src/features/exportacion/excel/zip';
import {
  celda,
  copiaTemporal,
  crearTemporal,
  datosPieza,
  entradaOperativa,
  limpiarTemporal,
  mutarPieza,
  xmlPieza,
  PIEZA_COMPARTIDAS_OP,
  PIEZA_HOJA_OP,
} from './soporte';

const materialesExcedentes: readonly EntradaModeloPlanilla['materiales'][number][] = Array.from(
  { length: 17 },
  (_, indice) => ({
    tipo: 'MP',
    descripcion: `Material ${indice}`,
    cantidad: '1.0000',
    unidad: 'kg',
    costoUnitarioCotizado: '1.0000',
    costoUnitarioReal: null,
  }),
);

const etapasExcedentes: readonly EntradaModeloPlanilla['comparativa'][number][] = Array.from(
  { length: 11 },
  (_, indice) => ({
    etapaId: `e${indice}`,
    nombreEtapa: `Etapa ${indice}`,
    horasVendidas: '1.00',
    horasReales: '1.00',
    desvioHoras: '0.00',
    porcentajeConsumo: null,
    alertaDesvio: false,
  }),
);

function llenarFilasMaquinas(original: Buffer, cantidad: number): Buffer {
  let resultado = original;
  for (let indice = 0; indice < cantidad; indice += 1) {
    const fila = 30 + indice;
    const referencia = `D${fila}`;
    const estilo = fila === 47 ? '60' : '53';
    const actual = celda(xmlPieza(resultado, PIEZA_HOJA_OP), referencia);
    resultado = mutarPieza(resultado, PIEZA_HOJA_OP, (datos) =>
      Buffer.from(
        datos.toString('utf8').replace(actual, `<c r="${referencia}" s="${estilo}"><v>1</v></c>`),
        'utf8',
      ),
    );
  }
  return resultado;
}

const temporal = crearTemporal();
afterAll(() => limpiarTemporal(temporal));

describe('C-15/3 MAP operativo y plano en O7', () => {
  it('3.3 el MAP expone el plano y la celda O7 se escribe como inlineStr conservando estilo y merge', () => {
    const modelo = construirModeloPlanilla(entradaOperativa());
    const mapa = mapearModeloACeldas(modelo);
    const original = copiaTemporal(temporal);

    expect(mapa.codigoPlano).toBe('PL-2026-045');

    const salida = parchearPlantilla('op', original, {}, mapa.codigoPlano ?? null);
    const hoja = xmlPieza(salida, PIEZA_HOJA_OP);

    expect(celda(hoja, 'O7')).toBe(
      '<c r="O7" s="73" t="inlineStr"><is><t>ID Plano: PL-2026-045</t></is></c>',
    );
    expect(hoja).toContain('<mergeCell ref="O7:R8"/>');
    expect(datosPieza(salida, PIEZA_COMPARTIDAS_OP).equals(datosPieza(original, PIEZA_COMPARTIDAS_OP))).toBe(true);
    for (const referencia of ['J7', 'K7', 'L7', 'M7', 'N7', 'J8', 'K8', 'L8', 'M8', 'N8']) {
      expect(celda(hoja, referencia)).toBe(celda(xmlPieza(original, PIEZA_HOJA_OP), referencia));
    }
  });

  it.each([
    { plano: 'PL-2026-045', esperado: 'ID Plano: PL-2026-045', codigoMapa: 'PL-2026-045' },
    { plano: null, esperado: 'ID Plano: S/P', codigoMapa: '' },
  ])('3.5 genera la salida con plano=$plano y O7="$esperado"', ({ plano, esperado, codigoMapa }) => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa({ codigoPlano: plano })));
    const salida = generarOp(original, mapa, plano);
    const hoja = xmlPieza(salida, PIEZA_HOJA_OP);

    expect(mapa.codigoPlano).toBe(codigoMapa);
    expect(celda(hoja, 'O7')).toBe(
      `<c r="O7" s="73" t="inlineStr"><is><t>${esperado}</t></is></c>`,
    );
    expect(celda(hoja, 'D7')).toContain('<is><t>OP-2026-001</t></is>');
    expect(celda(hoja, 'D10')).toContain('<is><t>ACME S.A.</t></is>');
    expect(celda(hoja, 'D11')).toContain('<is><t>Bomba a embolo J-30 SIAM</t></is>');
    expect(celda(hoja, 'O10')).toContain('<is><t>2026-12-15</t></is>');
    expect(celda(hoja, 'D17')).toContain('Desarme');
    expect(celda(hoja, 'Q17')).toContain('<v>3.00</v>');
    expect(celda(hoja, 'C49')).toContain('<v>2.0000</v>');
    expect(celda(hoja, 'D49')).toContain('[MP] Acero');
    expect(datosPieza(salida, PIEZA_COMPARTIDAS_OP).equals(datosPieza(original, PIEZA_COMPARTIDAS_OP))).toBe(true);
  });

  it('3.5 rechaza 17 materiales antes de devolver Buffer y sin mutar la plantilla', () => {
    const original = copiaTemporal(temporal);
    const hashAntes = hashDatos(original);
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ materiales: [...materialesExcedentes] })),
    );

    expect(() => generarOp(original, mapa, null)).toThrow('desbordamiento de materiales: 17 > 16');
    expect(hashDatos(original)).toBe(hashAntes);
  });

  it('3.5 rechaza 11 etapas de mano de obra y 18 filas de máquinas', () => {
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ comparativa: [...etapasExcedentes] })),
    );

    expect(() => generarOp(copiaTemporal(temporal), mapa, null)).toThrow(
      'desbordamiento de etapas de mano de obra: 11 > 10',
    );
    const mapaLimpio = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));
    expect(() => validarLimitesOp(mapaLimpio, 18)).toThrow(
      'desbordamiento de filas de máquinas: 18 > 17',
    );
  });

  it('Q6 rechaza 18 filas de máquinas a través de generarOp antes de devolver Buffer', () => {
    const canonico = copiaTemporal(temporal);
    const original = llenarFilasMaquinas(canonico, 18);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    expect(() => generarOp(original, mapa, 'PL-2026-045', canonico)).toThrow(
      'desbordamiento de filas de máquinas: 18 > 17',
    );
  });

  it('Q6 rechaza 17 materiales a través de generarOp', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ materiales: [...materialesExcedentes] })),
    );

    expect(() => generarOp(original, mapa, null)).toThrow('desbordamiento de materiales: 17 > 16');
  });

  it('Q6 rechaza 11 etapas a través de generarOp', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(
      construirModeloPlanilla(entradaOperativa({ comparativa: [...etapasExcedentes] })),
    );

    expect(() => generarOp(original, mapa, null)).toThrow(
      'desbordamiento de etapas de mano de obra: 11 > 10',
    );
  });

  it('3.5 conserva U:X, W47 y X47 sin importes nuevos', () => {
    const original = copiaTemporal(temporal);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));
    const salida = generarOp(original, mapa, 'PL-2026-045');
    const hojaOriginal = xmlPieza(original, PIEZA_HOJA_OP);
    const hojaSalida = xmlPieza(salida, PIEZA_HOJA_OP);

    const originales = mapaCeldas(hojaOriginal);
    const salidas = mapaCeldas(hojaSalida);
    let conservadas = 0;
    for (const fila of Array.from({ length: 17 }, (_, indice) => 49 + indice)) {
      for (const columna of ['U', 'V', 'W', 'X']) {
        const referencia = `${columna}${fila}`;
        const valorOriginal = originales.get(referencia);
        if (valorOriginal !== undefined) conservadas += 1;
        expect(salidas.get(referencia), referencia).toBe(valorOriginal);
      }
    }
    expect(conservadas).toBeGreaterThan(0);
    for (const referencia of ['W47', 'X47']) {
      expect(salidas.get(referencia)).toBe(originales.get(referencia));
    }
    expect(Object.keys(mapa).some((clave) => /margen|costo|montoVendido/.test(clave))).toBe(false);
  });
});
