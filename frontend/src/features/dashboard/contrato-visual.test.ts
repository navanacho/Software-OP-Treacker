import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = resolve(process.cwd());

function leer(rel: string): string {
  return readFileSync(join(raiz, rel), 'utf8');
}

function bloqueCss(css: string, clase: string): string {
  const indice = css.indexOf(`.${clase}`);
  if (indice < 0) return '';
  const llave = css.indexOf('{', indice);
  const fin = css.indexOf('}', llave);
  return css.slice(llave + 1, fin);
}

describe('contrato visual del dashboard (4.3)', () => {
  it('aplica tabular-nums a las cifras de KPI, la tabla y el desvío', () => {
    expect(bloqueCss(leer('src/shared/ui/TarjetaKpi.module.css'), 'cifra')).toContain('tabular-nums');
    expect(bloqueCss(leer('src/features/dashboard/components/TablaDesvios.module.css'), 'numero')).toContain('tabular-nums');
    expect(bloqueCss(leer('src/shared/ui/Tabla.module.css'), 'tabla')).toContain('tabular-nums');
  });

  it('usa la franja de precaución con token --hazard en estados vacío/error', () => {
    expect(bloqueCss(leer('src/shared/ui/EstadoMensaje.module.css'), 'franja')).toContain('var(--hazard)');
  });

  it('no usa literales hex en las primitivas ni en el módulo de desvíos', () => {
    const hex = /#[0-9a-fA-F]{3,8}\b/;
    for (const rel of [
      'src/shared/ui/TarjetaKpi.module.css',
      'src/shared/ui/EstadoMensaje.module.css',
      'src/features/dashboard/components/TablaDesvios.module.css',
    ]) {
      expect(leer(rel), rel).not.toMatch(hex);
    }
  });
});
