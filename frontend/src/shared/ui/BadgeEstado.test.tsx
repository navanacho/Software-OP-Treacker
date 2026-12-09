import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { BadgeEstado } from './BadgeEstado.tsx';
import estilos from './BadgeEstado.module.css';

afterEach(cleanup);

function clase(valor: string | undefined): string {
  if (valor === undefined) throw new Error('clase CSS no resuelta');
  return valor;
}

describe('BadgeEstado (2.3-2.4)', () => {
  it('compone la variante ok con clsx', () => {
    render(<BadgeEstado estado="ok">En plazo</BadgeEstado>);
    const badge = screen.getByTestId('badge-estado');
    expect(badge.textContent).toBe('En plazo');
    expect(badge.className).toContain(clase(estilos.badge));
    expect(badge.className).toContain(clase(estilos.ok));
  });

  it('compone la variante bad con clsx', () => {
    render(<BadgeEstado estado="bad">Atrasado</BadgeEstado>);
    const badge = screen.getByTestId('badge-estado');
    expect(badge.className).toContain(clase(estilos.bad));
    expect(badge.className).not.toContain(clase(estilos.ok));
  });

  it('soporta las variantes warn y done', () => {
    const { rerender } = render(<BadgeEstado estado="warn">En riesgo</BadgeEstado>);
    expect(screen.getByTestId('badge-estado').className).toContain(clase(estilos.warn));
    rerender(<BadgeEstado estado="done">Terminado</BadgeEstado>);
    expect(screen.getByTestId('badge-estado').className).toContain(clase(estilos.done));
  });
});
