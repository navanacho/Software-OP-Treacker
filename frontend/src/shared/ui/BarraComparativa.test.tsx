import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { BarraComparativa } from './BarraComparativa.tsx';
import estilos from './BarraComparativa.module.css';

afterEach(cleanup);

function clase(valor: string | undefined): string {
  if (valor === undefined) throw new Error('clase CSS no resuelta');
  return valor;
}

function ancho(id: string): string {
  return (screen.getByTestId(id) as HTMLElement).style.width;
}

describe('BarraComparativa (2.5-2.6)', () => {
  it('dibuja la proporción vendidas/reales respecto al máximo y expone etiqueta accesible', () => {
    render(<BarraComparativa vendidas={40} reales={20} />);
    expect(ancho('barra-vendidas')).toBe('100%');
    expect(ancho('barra-reales')).toBe('50%');
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Horas vendidas: 40h, horas reales: 20h');
  });

  it('marca excedido cuando reales supera vendidas', () => {
    render(<BarraComparativa vendidas={40} reales={50} />);
    const reales = screen.getByTestId('barra-reales');
    expect(reales.className).toContain(clase(estilos.excedido));
    expect(ancho('barra-reales')).toBe('100%');
    expect(ancho('barra-vendidas')).toBe('80%');
  });

  it('no divide por cero cuando ambas horas son 0', () => {
    render(<BarraComparativa vendidas={0} reales={0} />);
    expect(ancho('barra-vendidas')).toBe('0%');
    expect(ancho('barra-reales')).toBe('0%');
    expect(screen.getByTestId('barra-reales').className).not.toContain(clase(estilos.excedido));
  });
});
