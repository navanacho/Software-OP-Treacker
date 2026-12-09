import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NavegacionPrincipal } from './NavegacionPrincipal.tsx';
import estilos from './NavegacionPrincipal.module.css';

afterEach(cleanup);

function clase(valor: string | undefined): string {
  if (valor === undefined) throw new Error('clase CSS no resuelta');
  return valor;
}

function renderEn(ruta: string) {
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <NavegacionPrincipal />
    </MemoryRouter>,
  );
}

describe('NavegacionPrincipal (2.10-2.13)', () => {
  it('expone los enlaces Tablero (/) y Dashboard (/dashboard)', () => {
    renderEn('/');
    expect(screen.getByRole('link', { name: 'Tablero' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('href')).toBe('/dashboard');
  });

  it('no ofrece selector de tema ni pestaña de configuración', () => {
    renderEn('/');
    expect(screen.queryByRole('link', { name: /configuraci/i })).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: /tema|claro|oscuro/i })).toBeNull();
  });

  it('Tablero activo en / y Dashboard inactivo', () => {
    renderEn('/');
    const tablero = screen.getByRole('link', { name: 'Tablero' });
    const dashboard = screen.getByRole('link', { name: 'Dashboard' });
    expect(tablero.getAttribute('aria-current')).toBe('page');
    expect(tablero.className).toContain(clase(estilos.activa));
    expect(dashboard.getAttribute('aria-current')).toBeNull();
    expect(dashboard.className).not.toContain(clase(estilos.activa));
  });

  it('Dashboard activo en /dashboard y Tablero inactivo', () => {
    renderEn('/dashboard');
    const tablero = screen.getByRole('link', { name: 'Tablero' });
    const dashboard = screen.getByRole('link', { name: 'Dashboard' });
    expect(dashboard.getAttribute('aria-current')).toBe('page');
    expect(dashboard.className).toContain(clase(estilos.activa));
    expect(tablero.getAttribute('aria-current')).toBeNull();
    expect(tablero.className).not.toContain(clase(estilos.activa));
  });
});
