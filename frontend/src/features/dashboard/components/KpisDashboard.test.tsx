import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KpisDashboard } from './KpisDashboard.tsx';

const base = {
  horasVendidasTotales: '120.00',
  horasRealesTotales: '90.00',
  eficienciaGlobal: '75.00',
  conteoPorEstado: { Terminado: 1, Atrasado: 2, 'En riesgo': 3, 'En plazo': 4 },
  tiempoPromedioCicloDias: 12,
};

describe('KpisDashboard (3.8-3.9)', () => {
  it('muestra horas vendidas/reales, eficiencia, ciclo y conteo por estado', () => {
    render(<KpisDashboard kpis={base} />);
    expect(screen.getByText('120.00')).toBeTruthy();
    expect(screen.getByText('90.00')).toBeTruthy();
    expect(screen.getByText('75.00')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Terminado')).toBeTruthy();
    expect(screen.getByText('Atrasado')).toBeTruthy();
    expect(screen.getByText('En riesgo')).toBeTruthy();
    expect(screen.getByText('En plazo')).toBeTruthy();
    const cifras = screen.getAllByTestId('kpi-cifra').map((n) => n.textContent);
    expect(cifras).toContain('1');
    expect(cifras).toContain('2');
    expect(cifras).toContain('3');
    expect(cifras).toContain('4');
  });

  it('muestra — cuando eficiencia o ciclo son null', () => {
    render(<KpisDashboard kpis={{ ...base, eficienciaGlobal: null, tiempoPromedioCicloDias: null }} />);
    const cifras = screen.getAllByTestId('kpi-cifra').map((n) => n.textContent);
    expect(cifras.filter((c) => c === '—').length).toBe(2);
    expect(screen.getAllByText('120.00').length).toBeGreaterThan(0);
  });

  it('triangula 3.22b: eficiencia null no rompe y renderiza — junto a otros KPIs', () => {
    const { container } = render(<KpisDashboard kpis={{ ...base, eficienciaGlobal: null }} />);
    expect(container.textContent).toContain('120.00');
    expect(container.textContent).toContain('90.00');
    const cifras = screen.getAllByTestId('kpi-cifra').map((n) => n.textContent);
    expect(cifras).toContain('—');
    // tiempoPromedioCicloDias sigue visible
    expect(cifras).toContain('12');
  });
});
