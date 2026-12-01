import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { TarjetaOrden } from './TarjetaOrden.tsx';
import { TarjetaOrdenContenedor } from './TarjetaOrdenContenedor.tsx';
import { crearTarjeta } from '../../../../test/tablero/fixtures.ts';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function prepararDescarga() {
  vi.stubGlobal('URL', class URLStub extends URL {
    static override createObjectURL = vi.fn(() => 'blob:velco-test');
    static override revokeObjectURL = vi.fn();
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
}

function respuesta(nombre: string, status = 200): Response {
  const cabeceras = new Headers();
  if (status === 200) cabeceras.set('content-disposition', `attachment; filename="${nombre}"`);
  return new Response(status === 200 ? 'archivo' : JSON.stringify({ error: 'boom' }), {
    status,
    headers: cabeceras,
  });
}

describe('TarjetaOrden descargas (C-16, spec tablero-grilla-tarjetas)', () => {
  it('ofrece Costeo y OP para el id de la tarjeta sin columnas ni slider y sin tocar derivados', () => {
    const onDescargar = vi.fn();
    const { container } = render(<TarjetaOrden
      tarjeta={crearTarjeta({
        id: 'op-42',
        avance: 50,
        horasRealesTotales: '30.00',
        horasVendidasTotales: '40.00',
        porcentajeConsumo: '75.00',
      })}
      onAlternarEtapa={() => {}}
      onDescargar={onDescargar}
    />);

    fireEvent.click(screen.getByRole('button', { name: 'Descargar Costeo' }));
    fireEvent.click(screen.getByRole('button', { name: 'Descargar OP' }));
    expect(onDescargar.mock.calls).toEqual([['costeo'], ['op']]);
    expect(container.querySelector('[data-columna-etapa]')).toBeNull();
    expect(container.querySelector('input[type="range"]')).toBeNull();
    expect(screen.getByTestId('tarjeta-avance').textContent).toContain('50');
    expect(screen.getByTestId('tarjeta-horas').textContent).toContain('30.00 / 40.00');
    expect(screen.getByTestId('tarjeta-consumo').textContent).toContain('75%');
  });

  it('dos tarjetas con id distinto descargan de forma aislada y no comparten error', async () => {
    prepararDescarga();
    const fetchMock = vi
      .fn(async (_url: string) => respuesta('archivo.xlsx'))
      .mockResolvedValueOnce(respuesta('archivo.xlsx'));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <>
        <TarjetaOrdenContenedor tarjeta={crearTarjeta({ id: 'op-1', numeroOp: 'OT-1' })} onAlternarEtapa={() => {}} />
        <TarjetaOrdenContenedor tarjeta={crearTarjeta({ id: 'op-2', numeroOp: 'OT-2' })} onAlternarEtapa={() => {}} />
      </>,
    );

    const tarjetas = screen.getAllByTestId('tarjeta-orden');
    fireEvent.click(within(tarjetas[1] as HTMLElement).getByRole('button', { name: 'Descargar OP' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/ops/op-2/export?variante=op']);
    expect(within(tarjetas[0] as HTMLElement).queryByRole('alert')).toBeNull();
    expect(within(tarjetas[1] as HTMLElement).queryByRole('alert')).toBeNull();

    fetchMock.mockResolvedValueOnce(respuesta('sin-archivo.xlsx', 500));
    fireEvent.click(within(tarjetas[1] as HTMLElement).getByRole('button', { name: 'Descargar Costeo' }));
    await waitFor(() => expect(within(tarjetas[1] as HTMLElement).getByRole('alert')).toBeDefined());
    expect(within(tarjetas[0] as HTMLElement).queryByRole('alert')).toBeNull();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/ops/op-2/export?variante=op',
      '/api/ops/op-2/export?variante=costeo',
    ]);
  });
});
