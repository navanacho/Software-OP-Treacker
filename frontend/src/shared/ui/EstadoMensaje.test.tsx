import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { EstadoMensaje } from './EstadoMensaje.tsx';

afterEach(cleanup);

describe('EstadoMensaje (2.7-2.8)', () => {
  it('muestra el estado vacío con role status y la franja decorativa oculta', () => {
    render(<EstadoMensaje tipo="vacio" titulo="Sin datos" mensaje="No hay órdenes para los filtros aplicados." />);
    const estado = screen.getByTestId('estado-mensaje');
    expect(estado.getAttribute('role')).toBe('status');
    expect(estado.textContent).toContain('Sin datos');
    expect(estado.textContent).toContain('No hay órdenes para los filtros aplicados.');
    expect(estado.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('muestra el error con role alert', () => {
    render(<EstadoMensaje tipo="error" mensaje="No se pudo cargar el dashboard." />);
    const estado = screen.getByTestId('estado-mensaje');
    expect(estado.getAttribute('role')).toBe('alert');
    expect(estado.textContent).toContain('No se pudo cargar el dashboard.');
  });

  it('renderiza la acción cuando se provee', () => {
    render(<EstadoMensaje tipo="error" mensaje="Fallo de red" accion={<button>Reintentar</button>} />);
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeDefined();
  });
});
