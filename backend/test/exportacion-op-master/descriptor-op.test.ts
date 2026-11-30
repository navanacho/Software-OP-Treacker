import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import {
  descriptorPlantilla,
  FILAS_MANO_OBRA_OP,
  FILAS_MATERIALES_OP,
  FILAS_MAQUINAS_OP,
} from '../../src/features/exportacion/excel/inventario';
import { celdaUnica } from '../../src/features/exportacion/excel/xml';
import { leerZip } from '../../src/features/exportacion/excel/zip';

const raiz = resolve(process.cwd(), '..');
const plantillaOficial = join(raiz, 'Docs', 'FichasExcel', 'A - OP-MASTER.xlsx');
const temporal = mkdtempSync(join(tmpdir(), 'velco-c15-t3-descriptor-'));
const hojaOP = 'xl/worksheets/sheet1.xml';

afterAll(() => rmSync(temporal, { recursive: true, force: true }));

function copiaTemporal(): Buffer {
  const ruta = join(temporal, `op-${randomUUID()}.xlsx`);
  copyFileSync(plantillaOficial, ruta);
  return readFileSync(ruta);
}

function xmlHoja(contenido: Buffer): string {
  const pieza = leerZip(contenido).find((entrada) => entrada.nombre === hojaOP);
  if (pieza === undefined) throw new Error(`falta la pieza ${hojaOP}`);
  return pieza.datos.toString('utf8');
}

function referencias(primera: number, cantidad: number, columna: string): readonly string[] {
  return Array.from({ length: cantidad }, (_, indice) => `${columna}${primera + indice}`);
}

const referenciasEsperadas: readonly string[] = [
  'D7', 'D10', 'D11', 'O10', 'O7',
  ...referencias(17, FILAS_MANO_OBRA_OP, 'D'),
  ...referencias(17, FILAS_MANO_OBRA_OP, 'Q'),
  ...referencias(49, FILAS_MATERIALES_OP, 'C'),
  ...referencias(49, FILAS_MATERIALES_OP, 'D'),
];

describe('C-15/3 descriptor operativo de A - OP-MASTER', () => {
  it('3.1 declara solo las celdas maestras de los bloques autorizados', () => {
    const descriptor = descriptorPlantilla('op');
    const declaradas = descriptor.celdas.map((celda) => celda.referencia);

    expect([...declaradas].sort()).toEqual([...referenciasEsperadas].sort());
    expect([FILAS_MATERIALES_OP, FILAS_MANO_OBRA_OP, FILAS_MAQUINAS_OP]).toEqual([16, 10, 17]);
    expect(descriptor.piezasAutorizadas()).toEqual([hojaOP]);
  });

  it('3.1 excluye explícitamente las celdas sin fuente o con importes', () => {
    const declaradas = new Set(descriptorPlantilla('op').celdas.map((celda) => celda.referencia));
    const prohibidas = [
      ...['J7', 'K7', 'L7', 'M7', 'N7', 'J8', 'K8', 'L8', 'M8', 'N8'],
      'B12', 'S12', 'D69', 'D70',
      ...referencias(30, 17, 'D'),
      ...referencias(30, 17, 'Q'),
      ...Array.from({ length: 16 }, (_, indice) => `R${49 + indice}`),
      ...Array.from({ length: 16 }, (_, indice) => `S${49 + indice}`),
      ...Array.from({ length: 17 }, (_, indice) => `U${49 + indice}`),
      ...Array.from({ length: 17 }, (_, indice) => `X${49 + indice}`),
    ];

    for (const referencia of prohibidas) {
      expect(declaradas.has(referencia), referencia).toBe(false);
    }
  });

  it('3.1 cada celda declarada existe una sola vez en la hoja 1640', () => {
    const xml = xmlHoja(copiaTemporal());
    for (const celda of descriptorPlantilla('op').celdas) {
      expect(() => celdaUnica(xml, celda.referencia), celda.referencia).not.toThrow();
    }
  });
});
