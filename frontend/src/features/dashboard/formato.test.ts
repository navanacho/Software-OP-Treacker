import { describe, expect, it } from 'vitest';
import { esNegativo, formatearValorNulo } from './formato.ts';

describe('formato presentacional del dashboard (3.23)', () => {
  it('muestra — para valores nulos sin recalcular', () => {
    expect(formatearValorNulo(null)).toBe('—');
    expect(formatearValorNulo('25.00')).toBe('25.00');
  });

  it('detecta signo negativo sin invertirlo', () => {
    expect(esNegativo('-30.00')).toBe(true);
    expect(esNegativo('  -0.50 ')).toBe(true);
    expect(esNegativo('10.00')).toBe(false);
    expect(esNegativo('0.00')).toBe(false);
  });
});
