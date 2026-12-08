import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = resolve(process.cwd());
const globalCss = readFileSync(join(raiz, 'src/global.css'), 'utf8');

function archivos(directorio: string, extension: string): string[] {
  if (!existsSync(directorio)) return [];
  const entradas = readdirSync(directorio, { withFileTypes: true });
  return entradas.flatMap((entrada) => {
    const ruta = join(directorio, entrada.name);
    return entrada.isDirectory() ? archivos(ruta, extension) : ruta.endsWith(extension) ? [ruta] : [];
  });
}

function hexEn(contenido: string): string[] {
  return contenido.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
}

describe('guardian de tokens (tranche 1)', () => {
  it('prohíbe hexadecimales en tsx y en módulos css de ui/dashboard/tokenizados', () => {
    const tsx = archivos(join(raiz, 'src'), '.tsx');
    for (const archivo of tsx) {
      const contenido = readFileSync(archivo, 'utf8');
      expect(hexEn(contenido), `hex en ${archivo}`).toEqual([]);
    }

    const cssRestringidos = [
      ...archivos(join(raiz, 'src/shared/ui'), '.module.css'),
      ...archivos(join(raiz, 'src/features/dashboard'), '.module.css'),
      join(raiz, 'src/features/tablero/TableroPage.module.css'),
      join(raiz, 'src/features/tablero/components/TarjetaOrden.module.css'),
    ];
    for (const archivo of cssRestringidos) {
      if (!existsSync(archivo)) continue;
      const contenido = readFileSync(archivo, 'utf8');
      expect(hexEn(contenido), `hex en ${archivo}`).toEqual([]);
    }
  });

  it('global.css no define clases globales del prototipo', () => {
    for (const clase of ['.wrap', '.card', '.kpis', '.st']) {
      expect(globalCss, `global.css define ${clase}`).not.toMatch(new RegExp(`\\${clase}\\s*\\{`));
    }
  });
});
