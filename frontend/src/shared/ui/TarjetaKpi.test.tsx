import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { TarjetaKpi } from './TarjetaKpi.tsx';

afterEach(cleanup);

describe('TarjetaKpi (2.5-2.6, 2.9 c)', () => {
  it('muestra cifra, título y subtítulo', () => {
    render(<TarjetaKpi cifra="80%" titulo="Eficiencia" subtitulo="Horas reales / vendidas" />);
    expect(screen.getByTestId('kpi-cifra').textContent).toBe('80%');
    expect(screen.getByTestId('tarjeta-kpi').textContent).toContain('Eficiencia');
    expect(screen.getByTestId('tarjeta-kpi').textContent).toContain('Horas reales / vendidas');
  });

  it('muestra — cuando la cifra es null', () => {
    render(<TarjetaKpi cifra={null} titulo="Eficiencia" />);
    expect(screen.getByTestId('kpi-cifra').textContent).toBe('—');
  });

  it('respeta el valor 0 sin convertirlo en —', () => {
    render(<TarjetaKpi cifra={0} titulo="Atrasadas" />);
    expect(screen.getByTestId('kpi-cifra').textContent).toBe('0');
  });

  it('omite el subtítulo cuando no se provee', () => {
    render(<TarjetaKpi cifra={3} titulo="Órdenes" />);
    expect(screen.queryByTestId('kpi-subtitulo')).toBeNull();
  });
});
