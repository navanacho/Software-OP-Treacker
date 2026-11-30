import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { EntradaModeloPlanilla } from '@velco/domain';
import { celdaUnica } from '../../src/features/exportacion/excel/xml';
import { escribirZip, leerZip, type PiezaZip } from '../../src/features/exportacion/excel/zip';

export const PIEZA_HOJA_OP = 'xl/worksheets/sheet1.xml';
export const PIEZA_ENLACE_OP = 'xl/externalLinks/externalLink1.xml';
export const PIEZA_IMPRESION_OP = 'xl/printerSettings/printerSettings1.bin';
export const PIEZA_LIBRO_OP = 'xl/workbook.xml';
export const PIEZA_COMPARTIDAS_OP = 'xl/sharedStrings.xml';

const raiz = resolve(process.cwd(), '..');
export const RUTA_PLANTILLA_OP = join(raiz, 'Docs', 'FichasExcel', 'A - OP-MASTER.xlsx');

export function crearTemporal(): string {
  return mkdtempSync(join(tmpdir(), `velco-c15-t3-${randomUUID()}-`));
}

export function limpiarTemporal(directorio: string): void {
  rmSync(directorio, { recursive: true, force: true });
}

export function copiaTemporal(directorio: string): Buffer {
  const ruta = join(directorio, `op-${randomUUID()}.xlsx`);
  copyFileSync(RUTA_PLANTILLA_OP, ruta);
  return readFileSync(ruta);
}

export function piezasDe(contenido: Buffer): PiezaZip[] {
  return leerZip(contenido);
}

export function datosPieza(contenido: Buffer, nombre: string): Buffer {
  const pieza = piezasDe(contenido).find((entrada) => entrada.nombre === nombre);
  if (pieza === undefined) throw new Error(`falta la pieza ${nombre}`);
  return pieza.datos;
}

export function xmlPieza(contenido: Buffer, nombre: string): string {
  return datosPieza(contenido, nombre).toString('utf8');
}

export function celda(xml: string, referencia: string): string {
  return celdaUnica(xml, referencia);
}

export function mutarPieza(
  contenido: Buffer,
  nombre: string,
  cambio: (datos: Buffer) => Buffer,
): Buffer {
  const piezas = piezasDe(contenido).map((pieza) =>
    pieza.nombre === nombre ? { ...pieza, datos: cambio(pieza.datos) } : pieza,
  );
  return escribirZip(piezas);
}

export function mutarCelda(contenido: Buffer, referencia: string, reemplazo: string): Buffer {
  const original = celda(xmlPieza(contenido, PIEZA_HOJA_OP), referencia);
  return mutarPieza(contenido, PIEZA_HOJA_OP, (datos) =>
    Buffer.from(datos.toString('utf8').replace(original, reemplazo), 'utf8'),
  );
}

export function entradaOperativa(
  cambios: Partial<EntradaModeloPlanilla> = {},
): EntradaModeloPlanilla {
  return {
    cliente: 'ACME S.A.',
    numeroOp: 'OP-2026-001',
    materiales: [
      {
        tipo: 'MP',
        descripcion: 'Acero',
        cantidad: '2.0000',
        unidad: 'kg',
        costoUnitarioCotizado: '32.8250',
        costoUnitarioReal: '50.0000',
      },
      {
        tipo: 'INSUMOS',
        descripcion: 'Pintura',
        cantidad: '1.2345',
        unidad: null,
        costoUnitarioCotizado: '0.0000',
        costoUnitarioReal: null,
      },
      {
        tipo: 'TERCERIZADOS',
        descripcion: 'Rectificado',
        cantidad: '3.0000',
        unidad: 'UN',
        costoUnitarioCotizado: '10.0000',
        costoUnitarioReal: null,
      },
    ],
    horasVendidas: '10.00',
    horasReales: '8.00',
    valorHora: '32.8250',
    montoVendido: '1000.00',
    comparativa: [
      {
        etapaId: 'e1',
        nombreEtapa: 'Desarme',
        horasVendidas: '4.00',
        horasReales: '3.00',
        desvioHoras: '-1.00',
        porcentajeConsumo: '75.00',
        alertaDesvio: false,
      },
      {
        etapaId: 'e2',
        nombreEtapa: 'Pintura',
        horasVendidas: '6.00',
        horasReales: '5.00',
        desvioHoras: '-1.00',
        porcentajeConsumo: null,
        alertaDesvio: true,
      },
    ],
    incluirMargenes: false,
    codigoPlano: 'PL-2026-045',
    descripcionPieza: 'Bomba a embolo J-30 SIAM',
    fechaEntrega: '2026-12-15',
    ...cambios,
  };
}
