import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = resolve(process.cwd());

function clasesUsadas(tsxPath: string): string[] {
  const contenido = readFileSync(tsxPath, 'utf8');
  const coincidencias = [...contenido.matchAll(/estilos\.([A-Za-z0-9_]+)/g)]
    .map((m) => m[1])
    .filter((nombre): nombre is string => typeof nombre === 'string');
  return [...new Set(coincidencias)];
}

function reglasDefinidas(cssModulePath: string): Set<string> {
  if (!existsSync(cssModulePath)) return new Set();
  const contenido = readFileSync(cssModulePath, 'utf8');
  const coincidencias = [...contenido.matchAll(/\.([A-Za-z0-9_-]+)\s*\{/g)]
    .map((m) => m[1])
    .filter((nombre): nombre is string => typeof nombre === 'string');
  return new Set(coincidencias);
}

function assertClasesDefinidas(tsxRel: string, cssRel: string): void {
  const tsx = join(raiz, tsxRel);
  const css = join(raiz, cssRel);
  const usadas = clasesUsadas(tsx);
  const definidas = reglasDefinidas(css);
  const faltantes = usadas.filter((nombre) => !definidas.has(nombre));
  expect(faltantes, `clases usadas en ${tsxRel} sin regla en ${cssRel}: ${faltantes.join(', ')}`).toEqual([]);
}

describe('guardian de clases CSS Modules del tablero', () => {
  it('TableroPage define todas las clases usadas por el componente', () => {
    assertClasesDefinidas(
      'src/features/tablero/TableroPage.tsx',
      'src/features/tablero/TableroPage.module.css',
    );
  });

  it('TarjetaOrden define todas las clases usadas por el componente', () => {
    assertClasesDefinidas(
      'src/features/tablero/components/TarjetaOrden.tsx',
      'src/features/tablero/components/TarjetaOrden.module.css',
    );
  });
});
