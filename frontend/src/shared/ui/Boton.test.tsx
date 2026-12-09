import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Boton } from './Boton.tsx';
import estilos from './Boton.module.css';

afterEach(cleanup);

function clase(valor: string | undefined): string {
  if (valor === undefined) throw new Error('clase CSS no resuelta');
  return valor;
}

describe('Boton (2.1-2.2)', () => {
  it('renderiza el contenido y usa la variante primaria por defecto', () => {
    render(<Boton>Guardar</Boton>);
    const boton = screen.getByRole('button', { name: 'Guardar' });
    expect(boton.className).toContain(clase(estilos.boton));
    expect(boton.className).toContain(clase(estilos.primario));
    expect(boton.getAttribute('type')).toBe('button');
  });

  it('compone la variante ghost con clsx y respeta className externo', () => {
    render(
      <Boton variante="ghost" className="extra">
        Cancelar
      </Boton>,
    );
    const boton = screen.getByRole('button', { name: 'Cancelar' });
    expect(boton.className).toContain(clase(estilos.ghost));
    expect(boton.className).not.toContain(clase(estilos.primario));
    expect(boton.className).toContain('extra');
  });

  it('propaga onClick y disabled', () => {
    let clicks = 0;
    render(
      <Boton
        onClick={() => {
          clicks += 1;
        }}
      >
        Accion
      </Boton>,
    );
    screen.getByRole('button', { name: 'Accion' }).click();
    expect(clicks).toBe(1);
    cleanup();
    render(<Boton disabled>Accion</Boton>);
    expect((screen.getByRole('button', { name: 'Accion' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
