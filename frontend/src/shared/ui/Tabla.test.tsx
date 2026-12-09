import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Tabla } from './Tabla.tsx';

afterEach(cleanup);

describe('Tabla (2.7-2.8)', () => {
  it('renderiza la semántica table/thead/tbody con una cabecera por columna', () => {
    render(
      <Tabla cabeceras={['OP', 'Cliente', 'Horas reales']}>
        <tr>
          <td>1871</td>
          <td>ACME</td>
          <td>32</td>
        </tr>
      </Tabla>,
    );
    const tabla = screen.getByRole('table');
    expect(tabla.querySelector('thead')).not.toBeNull();
    expect(tabla.querySelector('tbody')).not.toBeNull();
    const cabeceras = screen.getAllByRole('columnheader');
    expect(cabeceras).toHaveLength(3);
    expect(cabeceras.map((cabecera) => cabecera.textContent)).toEqual(['OP', 'Cliente', 'Horas reales']);
    expect(cabeceras.every((cabecera) => cabecera.getAttribute('scope') === 'col')).toBe(true);
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('declara cifras tabulares (tabular-nums) en su módulo CSS', () => {
    const css = readFileSync(join(resolve(process.cwd()), 'src/shared/ui/Tabla.module.css'), 'utf8');
    expect(css).toContain('tabular-nums');
  });
});
