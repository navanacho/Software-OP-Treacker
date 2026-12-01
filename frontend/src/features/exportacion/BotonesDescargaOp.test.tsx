import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { BotonesDescargaOp } from './BotonesDescargaOp.tsx';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BotonesDescargaOp (C-16, D5)', () => {
  it('ofrece dos botones type="button" con nombres accesibles y pasa la variante al callback', () => {
    const onDescargar = vi.fn();
    render(<BotonesDescargaOp onDescargar={onDescargar} />);

    const costeo = screen.getByRole('button', { name: 'Descargar Costeo' });
    const op = screen.getByRole('button', { name: 'Descargar OP' });
    expect(costeo.getAttribute('type')).toBe('button');
    expect(op.getAttribute('type')).toBe('button');

    fireEvent.click(costeo);
    fireEvent.click(op);
    expect(onDescargar.mock.calls).toEqual([['costeo'], ['op']]);
  });

  it('deshabilita ambos botones durante la descarga y muestra el error en role="alert"', () => {
    const onDescargar = vi.fn();
    render(<BotonesDescargaOp onDescargar={onDescargar} descargando error="No se pudo generar el archivo" />);

    expect(screen.getByRole('alert').textContent).toBe('No se pudo generar el archivo');
    for (const nombre of ['Descargar Costeo', 'Descargar OP']) {
      expect((screen.getByRole('button', { name: nombre }) as HTMLButtonElement).disabled).toBe(true);
    }
    fireEvent.click(screen.getByRole('button', { name: 'Descargar OP' }));
    expect(onDescargar).not.toHaveBeenCalled();
  });

  it('permite una nueva pulsación cuando la descarga terminó y limpia el error del contenedor', () => {
    const onDescargar = vi.fn();
    const { rerender } = render(<BotonesDescargaOp onDescargar={onDescargar} error="Fallo anterior" />);
    expect(screen.getByRole('alert')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Descargar Costeo' }));
    expect(onDescargar.mock.calls).toEqual([['costeo']]);

    rerender(<BotonesDescargaOp onDescargar={onDescargar} />);
    expect(screen.queryByRole('alert')).toBeNull();
    expect((screen.getByRole('button', { name: 'Descargar Costeo' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
