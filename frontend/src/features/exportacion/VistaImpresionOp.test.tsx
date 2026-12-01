import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { crearDetalle, crearMaterialDetalle } from '../../../test/ordenes/fixtures.ts';
import { proyectarVistaImpresion } from './modeloVistaImpresion.ts';
import { VistaImpresionOp } from './VistaImpresionOp.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('VistaImpresionOp (C-16, D3/D6)', () => {
  it('muestra sólo datos operativos aunque el DTO traiga importes distintivos', () => {
    const detalle = crearDetalle({
      numeroOp: '1871',
      clienteNombre: 'ACME',
      descripcionPieza: 'Eje de prueba',
      codigoPlano: 'PL-2026-045',
      fechaEntrega: '2026-12-24',
      comparativaPorEtapa: [{
        etapaId: 'e-1',
        nombreEtapa: 'Corte',
        horasVendidas: '7.50',
        horasReales: '6.00',
        desvioHoras: '-1.50',
        porcentajeConsumo: '80.00',
        alertaDesvio: false,
      }],
      materiales: [crearMaterialDetalle({ descripcion: 'Acero', cantidad: '2.00', unidad: 'kg' })],
      montoVendido: '111111.11',
      costoMaterialesCotizado: '222222.22',
      costoMaterialesReal: '333333.33',
      margenReal: '444444.44',
      tasaGlobalNoConfigurada: true,
    });
    const { container } = render(<VistaImpresionOp vista={proyectarVistaImpresion(detalle)} />);

    const texto = container.textContent ?? '';
    for (const operativo of ['1871', 'ACME', 'Eje de prueba', 'PL-2026-045', '2026-12-24', 'Corte', '6.00', 'Acero', '2.00', 'kg']) {
      expect(texto, operativo).toContain(operativo);
    }
    for (const prohibido of [
      '111111.11', '222222.22', '333333.33', '444444.44',
      'Monto', 'Costo', 'Margen', 'Valor hora', 'Tasa global',
    ]) {
      expect(texto, prohibido).not.toContain(prohibido);
    }

    const codigo = readFileSync('src/features/exportacion/VistaImpresionOp.tsx', 'utf8');
    for (const campo of ['montoVendido', 'costoMaterialesCotizado', 'costoMaterialesReal', 'margenReal', 'costoUnitario', 'tasaGlobalNoConfigurada']) {
      expect(codigo, campo).not.toContain(campo);
    }
  });

  it('imprime exactamente una vez por clic, sin impresión automática, desde un botón fuera del área imprimible', () => {
    const imprimir = vi.fn();
    vi.stubGlobal('print', imprimir);
    render(<VistaImpresionOp vista={proyectarVistaImpresion(crearDetalle())} />);

    const boton = screen.getByRole('button', { name: 'Imprimir / guardar PDF' });
    expect(boton.getAttribute('type')).toBe('button');
    expect(imprimir).not.toHaveBeenCalled();

    const hoja = screen.getByTestId('vista-impresion-op');
    expect(hoja.contains(boton)).toBe(false);

    fireEvent.click(boton);
    expect(imprimir).toHaveBeenCalledTimes(1);
    fireEvent.click(boton);
    expect(imprimir).toHaveBeenCalledTimes(2);
  });

  it('muestra ID Plano: S/P, lista vacía de etapas y material sin unidad', () => {
    const vista = proyectarVistaImpresion(crearDetalle({
      codigoPlano: null,
      comparativaPorEtapa: [],
      materiales: [crearMaterialDetalle({ descripcion: 'Sin unidad', unidad: null })],
    }));
    const { container } = render(<VistaImpresionOp vista={vista} />);

    expect(screen.getByText('ID Plano: S/P')).toBeDefined();
    expect(screen.getByText('Sin etapas registradas.')).toBeDefined();
    expect(container.textContent).toContain('Sin unidad');
    expect(container.textContent).not.toContain('undefined');
  });
});
