import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TablaDesvios } from './TablaDesvios.tsx';

afterEach(cleanup);

const filas = [
  {
    numeroOp: 'OT-100',
    codigoPlano: 'PL-2026-045',
    cliente: 'ACME',
    estado: 'Atrasado' as const,
    horasVendidas: '120.00',
    horasReales: '150.00',
    desvioHoras: '-30.00',
    desvioPorcentaje: '-25.00',
    margenNeto: '1000.00',
  },
  {
    numeroOp: 'OT-200',
    codigoPlano: null,
    cliente: 'Beta',
    estado: 'En plazo' as const,
    horasVendidas: '50.00',
    horasReales: '40.00',
    desvioHoras: '10.00',
    desvioPorcentaje: '20.00',
    margenNeto: '500.00',
  },
  {
    numeroOp: 'OT-300',
    codigoPlano: null,
    cliente: null,
    estado: 'Terminado' as const,
    horasVendidas: '0.00',
    horasReales: '0.00',
    desvioHoras: '0.00',
    desvioPorcentaje: null,
    margenNeto: '0.00',
  },
];

describe('TablaDesvios (3.12-3.13)', () => {
  it('muestra las nueve columnas y badges de plano/estado', () => {
    render(<TablaDesvios filas={filas} />);
    for (const col of ['N° OP', 'ID Plano', 'Cliente', 'Estado', 'Horas Vendidas', 'Horas Reales', 'Desvío (hs)', 'Desvío (%)', 'Margen Neto']) {
      expect(screen.getByRole('columnheader', { name: col })).toBeTruthy();
    }
    expect(screen.getByText('Plano: PL-2026-045')).toBeTruthy();
    expect(screen.getAllByText('Sin plano').length).toBeGreaterThan(0);
    expect(screen.getByText('Atrasado')).toBeTruthy();
  });

  it('alinea cifras y marca desvío negativo con clase semántica', () => {
    render(<TablaDesvios filas={filas} />);
    const celdaDesvio = screen.getAllByText('-30.00')[0]?.closest('td');
    expect(celdaDesvio?.className).toContain('numero');
    expect(celdaDesvio?.className).toContain('negativo');
    const celdaPositiva = screen.getAllByText('10.00')[0]?.closest('td');
    expect(celdaPositiva?.className).toContain('positivo');
  });
});

describe('TablaDesvios ordenamiento (3.14-3.15, 3.22a)', () => {
  it('expone botones de orden en cabeceras y refleja aria-sort en la columna activa', () => {
    const onOrdenar = vi.fn();
    const { container } = render(<TablaDesvios filas={filas} ordenarPor="numeroOp" orden="asc" onOrdenar={onOrdenar} />);
    const thOp = Array.from(container.querySelectorAll('th')).find((n) => n.textContent?.includes('N° OP'));
    expect(thOp?.getAttribute('aria-sort')).toBe('ascending');

    fireEvent.click(screen.getByRole('button', { name: 'Horas Reales' }));
    expect(onOrdenar).toHaveBeenCalledWith('horasReales');

    const thHoras = Array.from(container.querySelectorAll('th')).find((n) => n.textContent?.includes('Horas Reales'));
    expect(thHoras?.getAttribute('aria-sort')).toBe('none');
  });

  it('triangula horasReales: asc muestra ascending y desc muestra descending', () => {
    const onOrdenar = vi.fn();
    const { container, rerender } = render(
      <TablaDesvios filas={filas} ordenarPor="horasReales" orden="asc" onOrdenar={onOrdenar} />,
    );
    const th = () => Array.from(container.querySelectorAll('th')).find((n) => n.textContent?.includes('Horas Reales'));
    expect(th()?.getAttribute('aria-sort')).toBe('ascending');
    fireEvent.click(screen.getByRole('button', { name: 'Horas Reales' }));
    expect(onOrdenar).toHaveBeenCalledWith('horasReales');

    rerender(<TablaDesvios filas={filas} ordenarPor="horasReales" orden="desc" onOrdenar={onOrdenar} />);
    expect(th()?.getAttribute('aria-sort')).toBe('descending');
  });
});

describe('TablaDesvios desvío % (3.18-3.19)', () => {
  it('muestra leyenda positivo = ahorro y no invierte signo; null muestra —', () => {
    render(<TablaDesvios filas={filas} />);
    expect(screen.getByText(/positivo = ahorro/)).toBeTruthy();
    const celdaAhorro = screen.getAllByText('20.00')[0]?.closest('td');
    expect(celdaAhorro?.className).toContain('positivo');
    expect(celdaAhorro?.textContent).toBe('20.00');
    const celdaPerdida = screen.getAllByText('-25.00')[0]?.closest('td');
    expect(celdaPerdida?.className).toContain('negativo');
    expect(celdaPerdida?.textContent).toBe('-25.00');
    const celdas = screen.getAllByRole('cell');
    const celdaNull = celdas.find((c) => c.textContent === '—');
    expect(celdaNull).toBeTruthy();
  });
});

describe('TablaDesvios accesibilidad (4.1, 4.5a)', () => {
  it('usa th con scope=col y un botón de orden nativo focusable', () => {
    const onOrdenar = vi.fn();
    const { container } = render(
      <TablaDesvios filas={filas} ordenarPor="numeroOp" orden="asc" onOrdenar={onOrdenar} />,
    );

    const ths = Array.from(container.querySelectorAll('th'));
    expect(ths.length).toBe(9);
    expect(ths.every((th) => th.getAttribute('scope') === 'col')).toBe(true);

    const boton = screen.getByRole('button', { name: 'Horas Reales' }) as HTMLButtonElement;
    expect(boton.tagName).toBe('BUTTON');
    boton.focus();
    expect(document.activeElement).toBe(boton);
  });
});
