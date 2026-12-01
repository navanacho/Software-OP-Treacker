import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { nombreDesdeContentDisposition } from './nombreDesdeContentDisposition.ts';

describe('nombreDesdeContentDisposition (C-16, D2)', () => {
  it('toma el nombre literal de filename entre comillas', () => {
    expect(nombreDesdeContentDisposition('attachment; filename="COSTEO_1871_Metalurgica.xlsx"')).toBe(
      'COSTEO_1871_Metalurgica.xlsx',
    );
  });

  it('usa filename*=UTF-8 como respaldo y devuelve null sin cabecera', () => {
    expect(nombreDesdeContentDisposition("attachment; filename*=UTF-8''OP_1871_Metalurgica.xlsx")).toBe(
      'OP_1871_Metalurgica.xlsx',
    );
    expect(nombreDesdeContentDisposition(null)).toBeNull();
  });

  it('rechaza nombres vacíos y con .., / o \\', () => {
    expect(nombreDesdeContentDisposition('attachment; filename=""')).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; filename="COSTEO_..xlsx"')).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; filename="../COSTEO.xlsx"')).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; filename="..\\COSTEO.xlsx"')).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; filename="C:\\plantillas\\COSTEO.xlsx"')).toBeNull();
  });

  it('prefiere filename cuando ambos están presentes y decodifica el respaldo UTF-8', () => {
    expect(
      nombreDesdeContentDisposition(
        'attachment; filename="COSTEO_oficial.xlsx"; filename*=UTF-8\'\'OP_alternativo.xlsx',
      ),
    ).toBe('COSTEO_oficial.xlsx');
    expect(nombreDesdeContentDisposition("attachment; filename*=UTF-8''OP_1871_Metalurgica.xlsx")).toBe(
      'OP_1871_Metalurgica.xlsx',
    );
  });

  it('rechaza respaldo mal formado, sin filename y con nombre de sólo espacios', () => {
    expect(nombreDesdeContentDisposition("attachment; filename*=UTF-8''OP_%E0.xlsx")).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; inline')).toBeNull();
    expect(nombreDesdeContentDisposition('')).toBeNull();
    expect(nombreDesdeContentDisposition('attachment; filename="   "')).toBeNull();
  });

  it('no hardcodea prefijos de nombre en el código de producción', () => {
    const fuente = readFileSync(resolve(process.cwd(), 'src/features/exportacion/nombreDesdeContentDisposition.ts'), 'utf8');
    expect(fuente).not.toMatch(/COSTEO_|OP_/);
  });
});
