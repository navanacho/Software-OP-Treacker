import { afterAll, describe, expect, it } from 'vitest';
import { construirModeloPlanilla } from '@velco/domain';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo';
import { generarOp } from '../../src/features/exportacion/excel/op';
import {
  copiaTemporal,
  crearTemporal,
  entradaOperativa,
  limpiarTemporal,
  mutarCelda,
  mutarPieza,
  PIEZA_ENLACE_OP,
  PIEZA_IMPRESION_OP,
  PIEZA_LIBRO_OP,
} from './soporte';

const temporal = crearTemporal();
afterAll(() => limpiarTemporal(temporal));

interface CasoMutacion {
  nombre: string;
  mutar: (original: Buffer) => Buffer;
  esperado: string;
}

function mutarEnlace(atributo: string): (original: Buffer) => Buffer {
  return (original) =>
    mutarPieza(original, PIEZA_ENLACE_OP, (datos) =>
      Buffer.from(
        datos.toString('utf8').replace('<externalLink', `<externalLink ${atributo}="1"`),
        'utf8',
      ),
    );
}

function mutarByteImpresion(ultimo: boolean): (original: Buffer) => Buffer {
  return (original) =>
    mutarPieza(original, PIEZA_IMPRESION_OP, (datos) => {
      const copia = Buffer.from(datos);
      const indice = ultimo ? copia.length - 1 : 0;
      const valor = copia[indice];
      if (valor === undefined) throw new Error('la pieza de impresión está vacía');
      copia[indice] = valor ^ 0xff;
      return copia;
    });
}

function mutarArea(quitar: boolean): (original: Buffer) => Buffer {
  return (original) =>
    mutarPieza(original, PIEZA_LIBRO_OP, (datos) => {
      const xml = datos.toString('utf8');
      const cambiado = quitar
        ? xml.replace(/<definedName\s+name="_xlnm\.Print_Area"[^>]*>[\s\S]*?<\/definedName>/, '')
        : xml.replace("'1640'!$A:$S", "'1640'!$A:$T");
      return Buffer.from(cambiado, 'utf8');
    });
}

function mutarTexto(referencia: string, estilo: string): (original: Buffer) => Buffer {
  return (original) =>
    mutarCelda(
      original,
      referencia,
      `<c r="${referencia}" s="${estilo}" t="inlineStr"><is><t>MUTADO</t></is></c>`,
    );
}

const mutaciones: readonly CasoMutacion[] = [
  {
    nombre: 'externalLink1.xml / atributo',
    mutar: mutarEnlace('mutado'),
    esperado: 'pieza=xl/externalLinks/externalLink1.xml',
  },
  {
    nombre: 'externalLink1.xml / segundo atributo',
    mutar: mutarEnlace('segundo'),
    esperado: 'pieza=xl/externalLinks/externalLink1.xml',
  },
  {
    nombre: 'printerSettings1.bin / primer byte',
    mutar: mutarByteImpresion(false),
    esperado: 'pieza=xl/printerSettings/printerSettings1.bin',
  },
  {
    nombre: 'printerSettings1.bin / último byte',
    mutar: mutarByteImpresion(true),
    esperado: 'pieza=xl/printerSettings/printerSettings1.bin',
  },
  {
    nombre: '_xlnm.Print_Area / valor',
    mutar: mutarArea(false),
    esperado: 'pieza=xl/workbook.xml',
  },
  {
    nombre: '_xlnm.Print_Area / definición ausente',
    mutar: mutarArea(true),
    esperado: 'pieza=xl/workbook.xml',
  },
  {
    nombre: 'J7:N8 / J7',
    mutar: mutarTexto('J7', '75'),
    esperado: 'celda=1640!J7',
  },
  {
    nombre: 'J7:N8 / N8',
    mutar: mutarTexto('N8', '75'),
    esperado: 'celda=1640!N8',
  },
  {
    nombre: 'celda no declarada / D69',
    mutar: mutarTexto('D69', '13'),
    esperado: 'celda=1640!D69',
  },
  {
    nombre: 'celda no declarada / U49',
    mutar: (original) =>
      mutarCelda(original, 'U49', '<c r="U49" s="49"><v>99</v></c>'),
    esperado: 'celda=1640!U49',
  },
];

describe('C-15/3 gate OOXML de OP', () => {
  it.each(mutaciones)('3.6 rechaza la mutación en $nombre', ({ mutar, esperado }) => {
    const canonico = copiaTemporal(temporal);
    const original = mutar(canonico);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    expect(() => generarOp(original, mapa, 'PL-2026-045', canonico)).toThrow(esperado);
  });

  it.each(mutaciones)('3.8 triangula dos mutaciones por pieza en $nombre', ({ mutar, esperado }) => {
    const canonico = copiaTemporal(temporal);
    const original = mutar(canonico);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    expect(() => generarOp(original, mapa, 'PL-2026-045', canonico)).toThrow(esperado);
  });

  it('3.8 segunda estrategia: localSheetId en workbook y U49 como shared string', () => {
    const canonico = copiaTemporal(temporal);
    const conLibro = mutarPieza(canonico, PIEZA_LIBRO_OP, (datos) =>
      Buffer.from(datos.toString('utf8').replace('localSheetId="0"', 'localSheetId="1"'), 'utf8'),
    );
    const original = mutarCelda(conLibro, 'U49', '<c r="U49" s="49" t="s"><v>7</v></c>');
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    let mensaje = '';
    try {
      generarOp(original, mapa, 'PL-2026-045', canonico);
    } catch (error: unknown) {
      if (error instanceof Error) mensaje = error.message;
    }
    expect(mensaje).toContain('pieza=xl/workbook.xml');
    expect(mensaje).toContain('celda=1640!U49');
    expect(mensaje).not.toContain('<c ');
    expect(mensaje).not.toContain('<v>');
  });

  it('3.8 el error conserva solo diff por hash, sin XML crudo', () => {
    const canonico = copiaTemporal(temporal);
    const original = mutarTexto('D69', '13')(canonico);
    const mapa = mapearModeloACeldas(construirModeloPlanilla(entradaOperativa()));

    let mensaje = '';
    try {
      generarOp(original, mapa, 'PL-2026-045', canonico);
    } catch (error: unknown) {
      if (error instanceof Error) mensaje = error.message;
    }
    expect(mensaje).toContain('celda=1640!D69');
    expect(mensaje).not.toContain('<c ');
    expect(mensaje).not.toContain('<v>');
  });
});
