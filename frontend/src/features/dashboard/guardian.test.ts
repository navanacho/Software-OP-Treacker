import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

function archivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    return e.isDirectory() ? archivos(ruta) : ruta;
  });
}

describe('guardian dashboard (3.20-3.21, R2/R3/R9)', () => {
  const raiz = resolve(process.cwd(), 'src/features/dashboard');
  const fuentes = archivos(raiz).filter((r) => /\.(ts|tsx)$/.test(r) && !r.includes('.test.'));
  const estilos = archivos(raiz).filter((r) => /\.module\.css$/.test(r));

  it('no importa funciones de cálculo de dominio ni tipos de cálculo', () => {
    const prohibidos = [
      /\bimport\s*\{[^}]*\b(filaDesvioOp|promedioPorEtapa|ordenarFilasDesvio|calcular[A-Za-z]+)\b[^}]*\}\s*from\b/,
      /\bimport\s+type\s*\{[^}]*\b(filaDesvioOp|promedioPorEtapa|ordenarFilasDesvio|calcular[A-Za-z]+)\b[^}]*\}\s*from\b/,
    ];
    for (const archivo of fuentes) {
      const contenido = readFileSync(archivo, 'utf8');
      for (const patron of prohibidos) {
        expect(contenido, `${archivo} importa cálculo de dominio`).not.toMatch(patron);
      }
    }
  });

  it('no usa any en código de producción del dashboard', () => {
    for (const archivo of fuentes) {
      const contenido = readFileSync(archivo, 'utf8');
      expect(contenido, `${archivo} usa any`).not.toMatch(/:\s*any\b|\bas\s+any\b|<any>/);
    }
  });

  it('no usa literales hex en tsx ni css modules del dashboard', () => {
    const hex = /#[0-9a-fA-F]{3,8}\b/;
    for (const archivo of [...fuentes, ...estilos]) {
      const contenido = readFileSync(archivo, 'utf8');
      expect(contenido, `${archivo} contiene hex`).not.toMatch(hex);
    }
  });
});
