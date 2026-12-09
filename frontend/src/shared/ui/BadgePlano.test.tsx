import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { BadgePlano } from './BadgePlano.tsx';
import estilos from './BadgePlano.module.css';

afterEach(cleanup);

function clase(valor: string | undefined): string {
  if (valor === undefined) throw new Error('clase CSS no resuelta');
  return valor;
}

describe('BadgePlano shared/ui (2.3-2.4, 2.9 b)', () => {
  it('muestra Plano: <codigo> sin normalizar el valor', () => {
    render(<BadgePlano codigoPlano="pl-2026-045" />);
    const badge = screen.getByTestId('badge-plano');
    expect(badge.textContent).toBe('Plano: pl-2026-045');
    expect(badge.className).toContain(clase(estilos.badge));
    expect(badge.className).not.toContain(clase(estilos.sinPlano));
  });

  it('muestra Sin plano cuando el DTO trae null y aplica la variante atenuada', () => {
    render(<BadgePlano codigoPlano={null} />);
    const badge = screen.getByTestId('badge-plano');
    expect(badge.textContent).toBe('Sin plano');
    expect(badge.textContent).not.toContain('null');
    expect(badge.className).toContain(clase(estilos.sinPlano));
  });
});
