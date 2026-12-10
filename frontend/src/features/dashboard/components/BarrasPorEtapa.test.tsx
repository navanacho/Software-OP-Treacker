import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BarrasPorEtapa } from './BarrasPorEtapa.tsx';

describe('BarrasPorEtapa (3.10-3.11)', () => {
  it('dibuja barras comparativas y promedios por etapa', () => {
    render(
      <BarrasPorEtapa
        promedios={[
          { nombreEtapa: 'Corte', horasVendidasTotales: '40.00', horasRealesTotales: '30.00', cantidadOps: 2, horasVendidasPromedio: '20.00', horasRealesPromedio: '15.00' },
          { nombreEtapa: 'Armado', horasVendidasTotales: '10.00', horasRealesTotales: '12.00', cantidadOps: 1, horasVendidasPromedio: '10.00', horasRealesPromedio: '12.00' },
        ]}
      />,
    );

    expect(screen.getByText('Corte')).toBeTruthy();
    expect(screen.getByText('Armado')).toBeTruthy();
    const barras = screen.getAllByTestId('barra-comparativa');
    expect(barras.length).toBe(2);
    expect(screen.getByText(/Prom\. vendidas: 20\.00 h/)).toBeTruthy();
    expect(screen.getByText(/Prom\. reales: 15\.00 h/)).toBeTruthy();
  });

  it('muestra — cuando un promedio es null', () => {
    render(
      <BarrasPorEtapa
        promedios={[
          { nombreEtapa: 'Pintura', horasVendidasTotales: '0.00', horasRealesTotales: '0.00', cantidadOps: 0, horasVendidasPromedio: null, horasRealesPromedio: null },
        ]}
      />,
    );
    expect(screen.getByText('Pintura')).toBeTruthy();
    expect(screen.getByText(/Prom\. vendidas: —/)).toBeTruthy();
    expect(screen.getByText(/Prom\. reales: —/)).toBeTruthy();
  });
});
