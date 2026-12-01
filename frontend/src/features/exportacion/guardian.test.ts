import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

function archivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(dir, entrada.name);
    return entrada.isDirectory() ? archivos(ruta) : [ruta];
  });
}

const PATRONES_PROHIBIDOS: ReadonlyArray<readonly [string, RegExp]> = [
  ['any', /:\s*any\b|\bas\s+any\b|<any>|any\[\]/],
  ['fastify', /from\s+['"]fastify['"]/],
  ['prisma', /from\s+['"](?:@prisma\/client|prisma)['"]/],
  ['exceljs', /from\s+['"]exceljs['"]/],
];

function detectarViolaciones(contenido: string): string[] {
  return PATRONES_PROHIBIDOS.filter(([, patron]) => patron.test(contenido)).map(([nombre]) => nombre);
}

function detectarClasesGlobales(contenido: string): string[] {
  return [...contenido.matchAll(/\.[a-zA-Z_][\w-]*/g)].map((coincidencia) => coincidencia[0]);
}

describe('guardian exportación (C-16, R2/R6/R9, D6)', () => {
  const raiz = resolve(process.cwd(), 'src/features/exportacion');
  const fuentes = archivos(raiz).filter((ruta) => /\.(ts|tsx)$/.test(ruta) && !ruta.includes('.test.'));

  it('detecta any e imports de frameworks de backend en código de ejemplo', () => {
    expect(detectarViolaciones('const x: any = 1;')).toContain('any');
    expect(detectarViolaciones("import fastify from 'fastify';")).toContain('fastify');
    expect(detectarViolaciones("import { PrismaClient } from '@prisma/client';")).toContain('prisma');
    expect(detectarViolaciones("import ExcelJS from 'exceljs';")).toContain('exceljs');
  });

  it('no marca código limpio como violación', () => {
    expect(detectarViolaciones("const nombre: string = 'archivo.xlsx';")).toEqual([]);
  });

  it('detecta clases globales nuevas en CSS de ejemplo', () => {
    expect(detectarClasesGlobales('.boton { color: red; }')).toEqual(['.boton']);
    expect(detectarClasesGlobales('body { margin: 0; }')).toEqual([]);
  });

  it('no usa any ni importa Fastify, Prisma o exceljs en la feature', () => {
    for (const archivo of fuentes) {
      const contenido = readFileSync(archivo, 'utf8');
      expect(detectarViolaciones(contenido), archivo).toEqual([]);
    }
  });

  it('no escribe nombres de archivo hardcodeados en la feature', () => {
    for (const archivo of fuentes) {
      const contenido = readFileSync(archivo, 'utf8');
      expect(contenido, archivo).not.toMatch(/COSTEO_|OP_/);
    }
  });

  it('no agrega clases globales en global.css', () => {
    const contenido = readFileSync(resolve(process.cwd(), 'src/global.css'), 'utf8');
    expect(detectarClasesGlobales(contenido)).toEqual([]);
  });
});
