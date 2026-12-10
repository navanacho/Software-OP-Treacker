import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { DashboardPage } from './DashboardPage.tsx';

const refetch = vi.fn();
const useDashboardMock = vi.fn();

vi.mock('./hooks/useDashboard.ts', () => ({
  useDashboard: (...args: unknown[]) => useDashboardMock(...args),
}));

describe('DashboardPage (3.6-3.7)', () => {
  beforeEach(() => {
    useDashboardMock.mockReset();
    refetch.mockReset();
  });

  it('muestra estado de carga', () => {
    useDashboardMock.mockReturnValue({ isLoading: true, isError: false, data: undefined, refetch });
    render(<DashboardPage />);
    expect(screen.getByText('Cargando dashboard...')).toBeTruthy();
  });

  it('muestra error con role=alert y acción de reintento', async () => {
    useDashboardMock.mockReturnValue({ isLoading: false, isError: true, data: undefined, refetch });
    render(<DashboardPage />);
    expect(screen.getByRole('alert')).toBeTruthy();
    screen.getByRole('button', { name: 'Reintentar' }).click();
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('muestra vacío sin filtros', () => {
    useDashboardMock.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch,
      data: { kpis: { horasVendidasTotales: '0.00', horasRealesTotales: '0.00', eficienciaGlobal: null, conteoPorEstado: { Terminado: 0, Atrasado: 0, 'En riesgo': 0, 'En plazo': 0 }, tiempoPromedioCicloDias: null }, promediosPorEtapa: [], filas: [] },
    });
    render(<DashboardPage />);
    expect(screen.getByText('No hay órdenes para mostrar.')).toBeTruthy();
  });

  it('muestra vacío con filtros activos', () => {
    useDashboardMock.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch,
      data: { kpis: { horasVendidasTotales: '0.00', horasRealesTotales: '0.00', eficienciaGlobal: null, conteoPorEstado: { Terminado: 0, Atrasado: 0, 'En riesgo': 0, 'En plazo': 0 }, tiempoPromedioCicloDias: null }, promediosPorEtapa: [], filas: [] },
    });
    render(<DashboardPage filtrosIniciales={{ estado: 'Atrasado' }} />);
    expect(screen.getByText('No hay resultados para los filtros seleccionados.')).toBeTruthy();
  });
});

const filaDemo = {
  numeroOp: 'OT-100',
  codigoPlano: 'PL-2026-045',
  cliente: 'ACME',
  estado: 'Atrasado' as const,
  horasVendidas: '120.00',
  horasReales: '150.00',
  desvioHoras: '-30.00',
  desvioPorcentaje: '-25.00',
  margenNeto: '1000.00',
};

function datosConFilas() {
  return {
    kpis: { horasVendidasTotales: '120.00', horasRealesTotales: '150.00', eficienciaGlobal: '80.00', conteoPorEstado: { Terminado: 1, Atrasado: 1, 'En riesgo': 0, 'En plazo': 0 }, tiempoPromedioCicloDias: 12 },
    promediosPorEtapa: [],
    filas: [filaDemo],
  };
}

describe('DashboardPage ordenamiento (3.14, 3.22a)', () => {
  beforeEach(() => {
    useDashboardMock.mockReset();
    refetch.mockReset();
  });

  it('al activar la cabecera Horas Reales envía ordenarPor/orden y alterna asc→desc', () => {
    useDashboardMock.mockReturnValue({ isLoading: false, isError: false, refetch, data: datosConFilas() });
    const { container } = render(<DashboardPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Horas Reales' }));
    let filtros = useDashboardMock.mock.calls.at(-1)?.[0];
    expect(filtros).toMatchObject({ ordenarPor: 'horasReales', orden: 'asc' });
    const thHoras = () => Array.from(container.querySelectorAll('th')).find((n) => n.textContent?.includes('Horas Reales'));
    expect(thHoras()?.getAttribute('aria-sort')).toBe('ascending');

    fireEvent.click(screen.getByRole('button', { name: 'Horas Reales' }));
    filtros = useDashboardMock.mock.calls.at(-1)?.[0];
    expect(filtros).toMatchObject({ ordenarPor: 'horasReales', orden: 'desc' });
    expect(thHoras()?.getAttribute('aria-sort')).toBe('descending');
  });
});
