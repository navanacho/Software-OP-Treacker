import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FiltrosDashboard } from './FiltrosDashboard.tsx';

afterEach(cleanup);

describe('FiltrosDashboard (3.16)', () => {
  it('renderiza período rotulado Fecha comprometida y envía fechaDesde/fechaHasta', () => {
    const onCambiar = vi.fn();
    render(<FiltrosDashboard filtros={{}} onCambiar={onCambiar} onLimpiar={() => {}} />);

    expect(screen.getByText('Fecha comprometida')).toBeTruthy();
    const desde = screen.getByLabelText('Desde') as HTMLInputElement;
    const hasta = screen.getByLabelText('Hasta') as HTMLInputElement;
    expect(desde.type).toBe('date');
    expect(hasta.type).toBe('date');

    fireEvent.change(desde, { target: { value: '2026-01-01' } });
    expect(onCambiar).toHaveBeenCalledWith(expect.objectContaining({ fechaDesde: '2026-01-01' }));
  });

  it('select de estado tiene Todas y los 4 estados agrupados en Activas/Terminadas', () => {
    const onCambiar = vi.fn();
    render(<FiltrosDashboard filtros={{}} onCambiar={onCambiar} onLimpiar={() => {}} />);

    const select = screen.getByRole('combobox', { name: 'Estado' }) as HTMLSelectElement;
    const opciones = Array.from(select.options).map((o) => o.textContent);
    expect(opciones).toContain('Todas');
    expect(opciones).toContain('Atrasado');
    expect(opciones).toContain('En riesgo');
    expect(opciones).toContain('En plazo');
    expect(opciones).toContain('Terminado');

    const grupos = Array.from(select.querySelectorAll('optgroup')).map((g) => g.label);
    expect(grupos).toContain('Activas');
    expect(grupos).toContain('Terminadas');

    const grupoActivas = Array.from(select.querySelectorAll('optgroup')).find((g) => g.label === 'Activas');
    const labelsActivas = Array.from(grupoActivas?.querySelectorAll('option') ?? []).map((o) => o.textContent);
    expect(labelsActivas).toEqual(['Atrasado', 'En riesgo', 'En plazo']);
    const grupoTerminadas = Array.from(select.querySelectorAll('optgroup')).find((g) => g.label === 'Terminadas');
    expect(Array.from(grupoTerminadas?.querySelectorAll('option') ?? []).map((o) => o.textContent)).toEqual(['Terminado']);

    fireEvent.change(select, { target: { value: '' } });
    const ultima = onCambiar.mock.calls[onCambiar.mock.calls.length - 1]?.[0];
    expect(ultima.estado).toBeUndefined();
  });

  it('bloquea rango inválido (desde > hasta) y muestra aviso inline', () => {
    const onCambiar = vi.fn();
    render(<FiltrosDashboard filtros={{ fechaDesde: '2026-05-01' }} onCambiar={onCambiar} onLimpiar={() => {}} />);

    const hasta = screen.getByLabelText('Hasta') as HTMLInputElement;
    fireEvent.change(hasta, { target: { value: '2026-04-01' } });

    expect(onCambiar).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('fecha');
  });

  it('ofrece limpiar filtros', () => {
    const onLimpiar = vi.fn();
    render(<FiltrosDashboard filtros={{ estado: 'Atrasado' }} onCambiar={() => {}} onLimpiar={onLimpiar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(onLimpiar).toHaveBeenCalledTimes(1);
  });
});
