import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { DetalleOpPage } from './DetalleOpPage.tsx';
import { crearDetalle } from '../../../test/ordenes/fixtures.ts';
import type { DetalleOpDTO } from '../../shared/domain-client/tipos.ts';

const ordenId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { 'content-type': 'application/json' } });
}

function respuestaArchivo(): Response {
  return new Response('archivo', {
    status: 200,
    headers: { 'content-disposition': 'attachment; filename="archivo.xlsx"' },
  });
}

function renderCon(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/ops/${ordenId}`]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function prepararFetch(detalle: DetalleOpDTO = crearDetalle({ id: ordenId })) {
  const fetchMock = vi.fn(async (url: URL | RequestInfo) => {
    const destino = String(url);
    if (destino.includes('/export?')) return respuestaArchivo();
    if (destino.endsWith('/horas')) return respuestaJson([]);
    return respuestaJson(detalle);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('DetalleOpPage descargas (C-16, spec detalle-op-ui)', () => {
  it('ofrece Costeo y OP junto a Editar y usa el id del detalle', async () => {
    const fetchMock = prepararFetch();
    vi.stubGlobal('URL', class URLStub extends URL {
      static override createObjectURL = vi.fn(() => 'blob:velco-test');
      static override revokeObjectURL = vi.fn();
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    renderCon(<DetalleOpPage ordenId={ordenId} />);
    expect(await screen.findByRole('link', { name: /editar/i })).toBeDefined();
    const costeo = await screen.findByRole('button', { name: 'Descargar Costeo' });
    const op = screen.getByRole('button', { name: 'Descargar OP' });
    expect(costeo.getAttribute('type')).toBe('button');
    expect(op.getAttribute('type')).toBe('button');

    fireEvent.click(costeo);
    fireEvent.click(op);
    await vi.waitFor(() => {
      const exportaciones = fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => url.includes('/export?'));
      expect(exportaciones).toEqual([
        `/api/ops/${ordenId}/export?variante=costeo`,
        `/api/ops/${ordenId}/export?variante=op`,
      ]);
    });
  });

  it('conserva las pestañas, los derivados y Editar tras agregar los accesos', async () => {
    const detalle = crearDetalle({
      id: ordenId,
      avance: 60,
      semaforo: 'En riesgo',
      comparativaPorEtapa: [{
        etapaId: 'e-1',
        nombreEtapa: 'Corte',
        horasVendidas: '7.50',
        horasReales: '6.00',
        desvioHoras: '-1.50',
        porcentajeConsumo: '80.00',
        alertaDesvio: false,
      }],
    });
    prepararFetch(detalle);
    renderCon(<DetalleOpPage ordenId={ordenId} />);

    expect(await screen.findByRole('tab', { name: 'Detalle' })).toBeDefined();
    expect(screen.getByRole('tab', { name: 'Análisis de Rentabilidad' }).getAttribute('aria-selected')).toBe('false');
    expect(screen.getByText(/Avance: 60%/)).toBeDefined();
    expect(screen.getByText(/Semáforo: En riesgo/)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Descargar OP' })).toBeDefined();

    fireEvent.click(screen.getByRole('tab', { name: 'Análisis de Rentabilidad' }));
    expect(await screen.findByRole('table', { name: /comparativa de horas por etapa/i })).toBeDefined();
    expect(screen.getByRole('rowheader', { name: 'Corte' }).parentElement?.textContent).toContain('6.00');

    fireEvent.click(screen.getByRole('tab', { name: 'Detalle' }));
    expect(await screen.findByRole('tabpanel', { name: 'Detalle' })).toBeDefined();
    expect(screen.getByText(/Avance: 60%/)).toBeDefined();
    expect(screen.getByRole('link', { name: /editar/i }).getAttribute('href')).toBe(`/ops/${ordenId}/editar`);
  });

  it('monta la vista de impresión sin importes y conserva las pestañas', async () => {
    const imprimir = vi.fn();
    vi.stubGlobal('print', imprimir);
    prepararFetch(crearDetalle({
      id: ordenId,
      numeroOp: '1871',
      descripcionPieza: 'Pieza a imprimir',
      montoVendido: '111111.11',
      costoMaterialesCotizado: '222222.22',
      margenReal: '333333.33',
      tasaGlobalNoConfigurada: true,
    }));

    renderCon(<DetalleOpPage ordenId={ordenId} />);
    const botonImprimir = await screen.findByRole('button', { name: 'Imprimir / guardar PDF' });
    const hoja = screen.getByTestId('vista-impresion-op');
    expect(hoja.contains(botonImprimir)).toBe(false);
    expect(imprimir).not.toHaveBeenCalled();

    fireEvent.click(botonImprimir);
    expect(imprimir).toHaveBeenCalledTimes(1);
    for (const operativo of ['1871', 'ACME', 'Pieza a imprimir', '2026-12-01']) {
      expect(hoja.textContent, operativo).toContain(operativo);
    }
    for (const prohibido of ['111111.11', '222222.22', '333333.33', 'Monto', 'Margen', 'Tasa global']) {
      expect(hoja.textContent, prohibido).not.toContain(prohibido);
    }
    expect(screen.getByRole('tab', { name: 'Detalle' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tab', { name: 'Análisis de Rentabilidad' })).toBeDefined();
    fireEvent.click(screen.getByRole('tab', { name: 'Análisis de Rentabilidad' }));
    expect(await screen.findByRole('tabpanel', { name: 'Análisis de Rentabilidad' })).toBeDefined();
  });
});
