import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { leerZip, type PiezaZip } from '../../src/features/exportacion/excel/zip';

const raizRepositorio = resolve(process.cwd(), '..');
const directorioOficial = join(raizRepositorio, 'Docs', 'FichasExcel');
const temporal = mkdtempSync(join(tmpdir(), 'velco-c15-t1-'));

const HASHES: Readonly<Record<string, string>> = {
  'MASTER COSTEO NUEVO.xlsx': '1FA2DA0031D2A06BBAC506057F3679D77CA835D1EB70B8657F19D95A47649602',
  'A - OP-MASTER.xlsx': '4154E5BAF8FB82B5BFD3FD48EE8C7AF8F05F5980E4EFA8627CB14562454F015A',
};

const NOMBRES = Object.keys(HASHES);

afterAll(() => rmSync(temporal, { recursive: true, force: true }));

function hashArchivo(ruta: string): string {
  return createHash('sha256').update(readFileSync(ruta)).digest('hex').toUpperCase();
}

function copiarPlantillas(): Readonly<Record<string, string>> {
  const directorio = mkdtempSync(join(temporal, 'caso-'));
  return Object.fromEntries(
    NOMBRES.map((nombre) => {
      const destino = join(directorio, nombre);
      copyFileSync(join(directorioOficial, nombre), destino);
      return [nombre, destino];
    }),
  );
}

function pieza(piezas: readonly PiezaZip[], nombre: string): PiezaZip {
  const encontrada = piezas.find((entrada) => entrada.nombre === nombre);
  if (encontrada === undefined) throw new Error(`falta la pieza OOXML ${nombre}`);
  return encontrada;
}

function celda(xml: string, referencia: string): string {
  const encontrada = xml.match(
    new RegExp(`<c r="${referencia}"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`),
  );
  if (encontrada === null) throw new Error(`falta la celda ${referencia} en la hoja 1640`);
  return encontrada[0] ?? '';
}

function columnas(primera: string, ultima: string): readonly string[] {
  const inicio = primera.charCodeAt(0);
  const fin = ultima.charCodeAt(0);
  return Array.from({ length: fin - inicio + 1 }, (_, indice) => String.fromCharCode(inicio + indice));
}

describe('C-15/1 SAFETY NET: hashes, copias temporales e inventario de la hoja 1640', () => {
  it('1.1 registra los SHA-256 de las dos plantillas oficiales antes de cualquier escritura', () => {
    for (const nombre of NOMBRES) {
      expect(hashArchivo(join(directorioOficial, nombre)), nombre).toBe(HASHES[nombre]);
    }
  });

  it('1.2 copia ambas plantillas a un directorio temporal fuera del repo y deja las originales intactas', () => {
    const copias = copiarPlantillas();
    expect(relative(raizRepositorio, temporal).startsWith('..')).toBe(true);
    expect(existsSync(join(directorioOficial, 'A - OP-MASTER.xlsx'))).toBe(true);
    for (const nombre of NOMBRES) {
      const ruta = copias[nombre];
      expect(ruta, nombre).toBeDefined();
      if (ruta === undefined) continue;
      expect(hashArchivo(ruta), nombre).toBe(HASHES[nombre]);
      expect(hashArchivo(join(directorioOficial, nombre)), nombre).toBe(HASHES[nombre]);
    }
  });

  it('1.3 congela el inventario de solo lectura de las celdas maestras autorizadas y el área de impresión', () => {
    const copias = copiarPlantillas();
    const ruta = copias['A - OP-MASTER.xlsx'];
    if (ruta === undefined) throw new Error('no se copió A - OP-MASTER.xlsx');
    const piezas = leerZip(readFileSync(ruta));
    const hoja = pieza(piezas, 'xl/worksheets/sheet1.xml').datos.toString('utf8');
    const libro = pieza(piezas, 'xl/workbook.xml').datos.toString('utf8');
    const strings = pieza(piezas, 'xl/sharedStrings.xml').datos.toString('utf8');

    expect(libro).toContain('<sheet name="1640" sheetId="2" r:id="rId1"/>');
    expect(libro).toContain(
      `<definedName name="_xlnm.Print_Area" localSheetId="0">'1640'!$A:$S</definedName>`,
    );
    expect(strings).toContain('uniqueCount="41"');
    expect((hoja.match(/<v>/g) ?? []).length).toBe(217);
    expect((hoja.match(/\[1\]/g) ?? []).length).toBe(2);

    expect(celda(hoja, 'D7')).toBe('<c r="D7" s="74"><v>1871</v></c>');
    expect(celda(hoja, 'D10')).toContain("'[1]FACTURACION REGISTRO'!");
    expect(celda(hoja, 'D10')).toContain('<v>VELCO SRL</v>');
    expect(celda(hoja, 'D11')).toContain("'[1]FACTURACION REGISTRO'!");
    expect(celda(hoja, 'D11')).toContain('<v>Bomba a embolo J-30 SIAM</v>');
    expect(celda(hoja, 'O10')).toBe('<c r="O10" s="77"/>');
    expect(celda(hoja, 'O7')).toBe('<c r="O7" s="73"/>');

    for (const fila of Array.from({ length: 10 }, (_, indice) => 17 + indice)) {
      const estilo = fila === 26 ? '65' : '64';
      for (const letra of columnas('D', 'H')) {
        expect(celda(hoja, `${letra}${fila}`), `${letra}${fila}`).toBe(
          `<c r="${letra}${fila}" s="${estilo}"/>`,
        );
      }
      expect(celda(hoja, `Q${fila}`)).toContain('<f');
      expect(celda(hoja, `Q${fila}`)).toContain('<v>0</v>');
    }

    for (const fila of Array.from({ length: 16 }, (_, indice) => 49 + indice)) {
      const estiloCantidad = fila === 49 ? '35' : fila === 64 ? '25' : '23';
      const estiloDescripcion = fila === 49 ? '63' : fila === 64 ? '56' : '55';
      expect(celda(hoja, `C${fila}`)).toBe(`<c r="C${fila}" s="${estiloCantidad}"/>`);
      for (const letra of columnas('D', 'Q')) {
        expect(celda(hoja, `${letra}${fila}`), `${letra}${fila}`).toBe(
          `<c r="${letra}${fila}" s="${estiloDescripcion}"/>`,
        );
      }
    }

    expect(celda(hoja, 'J7')).toBe('<c r="J7" s="75" t="s"><v>36</v></c>');
    expect(strings).toContain('<t xml:space="preserve">PC N°: </t>');
    for (const letra of columnas('K', 'N')) {
      expect(celda(hoja, `${letra}8`)).toBe(`<c r="${letra}8" s="75"/>`);
    }
    for (const letra of columnas('B', 'S')) {
      expect(celda(hoja, `${letra}12`)).toBe(`<c r="${letra}12" s="72"/>`);
    }
    for (const fila of Array.from({ length: 17 }, (_, indice) => 30 + indice)) {
      for (const letra of columnas('D', 'G')) {
        expect(celda(hoja, `${letra}${fila}`), `${letra}${fila}`).not.toContain('<v>');
      }
    }
    for (const fila of Array.from({ length: 16 }, (_, indice) => 49 + indice)) {
      for (const letra of columnas('R', 'S')) {
        expect(celda(hoja, `${letra}${fila}`), `${letra}${fila}`).not.toContain('<v>');
      }
    }
    expect(celda(hoja, 'D69')).toBe('<c r="D69" s="13"/>');
    expect(celda(hoja, 'D70')).toBe('<c r="D70" s="14"/>');
  });

  it('1.4 verifica byte a byte los tamaños del enlace externo y de la configuración de impresión', () => {
    const copias = copiarPlantillas();
    const ruta = copias['A - OP-MASTER.xlsx'];
    if (ruta === undefined) throw new Error('no se copió A - OP-MASTER.xlsx');
    const piezas = leerZip(readFileSync(ruta));
    const enlace = pieza(piezas, 'xl/externalLinks/externalLink1.xml');
    const impresion = pieza(piezas, 'xl/printerSettings/printerSettings1.bin');

    expect(enlace.datos.length).toBe(577125);
    expect(enlace.metadatos.originales).toBe(577125);
    expect(pieza(piezas, 'xl/externalLinks/_rels/externalLink1.xml.rels').datos.toString('utf8')).toContain(
      '/COMERCIAL/FG48%20-%20FACTURACION%20REGISTRO.xlsx',
    );
    expect(impresion.datos.length).toBe(3436);
    expect(impresion.metadatos.originales).toBe(3436);
  });

  it('1.1 al cierre vuelve a verificar los SHA-256 y falla si las plantillas cambiaron', () => {
    for (const nombre of NOMBRES) {
      expect(hashArchivo(join(directorioOficial, nombre)), nombre).toBe(HASHES[nombre]);
    }
  });
});
