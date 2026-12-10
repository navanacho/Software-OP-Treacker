import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { useDashboard } from './useDashboard.ts';

const respuestaValida = {
  kpis: {
    horasVendidasTotales: '120.00',
    horasRealesTotales: '90.00',
    eficienciaGlobal: '75.00',
    conteoPorEstado: { Terminado: 1, Atrasado: 2, 'En riesgo': 3, 'En plazo': 4 },
    tiempoPromedioCicloDias: 12,
  },
  promediosPorEtapa: [],
  filas: [],
};

type FetchMock = (url: string, init?: RequestInit) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

function Probe(props: { filtros: Parameters<typeof useDashboard>[0]; testId: string }) {
  const { data } = useDashboard(props.filtros);
  return <div data-testid={props.testId}>{data?.kpis.eficienciaGlobal ?? ''}</div>;
}

describe('useDashboard (3.3-3.5)', () => {
  it('triangula (a): reenvía estado=Atrasado como query', async () => {
    const fetchMock = vi.fn<FetchMock>(async () => ({ ok: true, json: async () => respuestaValida }));
    vi.stubGlobal('fetch', fetchMock);
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={cliente}>
        <Probe filtros={{ estado: 'Atrasado' }} testId="ef-a" />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('ef-a').textContent).toBe('75.00'));
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('/api/dashboard?');
    expect(url).toContain('estado=Atrasado');
    expect(url).not.toContain('ordenarPor=');
    vi.unstubAllGlobals();
  });

  it('triangula (b): reenvía ordenarPor=horasReales&orden=desc', async () => {
    const fetchMock = vi.fn<FetchMock>(async () => ({ ok: true, json: async () => respuestaValida }));
    vi.stubGlobal('fetch', fetchMock);
    const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={cliente}>
        <Probe filtros={{ ordenarPor: 'horasReales', orden: 'desc' }} testId="ef-b" />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('ef-b').textContent).toBe('75.00'));
    const url = String(fetchMock.mock.calls[0]?.[0] ?? '');
    expect(url).toContain('ordenarPor=horasReales');
    expect(url).toContain('orden=desc');
    expect(url).not.toContain('estado=');
    vi.unstubAllGlobals();
  });
});
