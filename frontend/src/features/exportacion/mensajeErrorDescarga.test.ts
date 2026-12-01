import { describe, expect, it } from 'vitest';
import { mensajeErrorDescarga } from './mensajeErrorDescarga.ts';

const FILTRADOS = [/EXCEL_TEMPLATES_DIR/, /EXCEL_UNC_BASE/, /\\\\/, /C:\\/];

describe('mensajeErrorDescarga (C-16, D4)', () => {
  it('500 tipado no expone el message crudo ni rutas del servidor', () => {
    const mensaje = mensajeErrorDescarga(500, {
      error: 'plantilla_no_encontrada',
      message: 'No se encontró la plantilla en \\\\servidor\\EXCEL_TEMPLATES_DIR\\ plantilla.xlsx',
    });
    expect(mensaje).toContain('falta la plantilla oficial');
    expect(mensaje).toContain('administración');
    expect(mensaje).not.toContain('No se encontró la plantilla en');
    for (const patron of FILTRADOS) expect(mensaje).not.toMatch(patron);
  });

  it('distingue 500 genérico, 404 y 422 con acciones concretas', () => {
    const generico = mensajeErrorDescarga(500);
    const red = mensajeErrorDescarga(0);
    const noEncontrado = mensajeErrorDescarga(404);
    const invalido = mensajeErrorDescarga(422);
    expect(generico).toBe(red);
    expect(generico).toContain('Intentá de nuevo en unos minutos');
    expect(noEncontrado).toContain('Verificá el N° de OP');
    expect(invalido).toContain('Volvé al detalle de la OP');
    expect(new Set([generico, noEncontrado, invalido]).size).toBe(3);
  });

  it('usa copia exacta y estable para 500 tipado y 500 genérico', () => {
    expect(mensajeErrorDescarga(500, { error: 'plantilla_no_encontrada' })).toBe(
      'No se pudo generar el archivo: falta la plantilla oficial. Contactá a administración y volvé a intentar más tarde.',
    );
    expect(mensajeErrorDescarga(500, { error: 'otro_error', message: 'ruta privada' })).toBe(
      'No se pudo generar el archivo por un problema del servicio. Intentá de nuevo en unos minutos; si persiste, contactá a administración.',
    );
    expect(mensajeErrorDescarga(503, null)).toBe(mensajeErrorDescarga(500));
  });

  it('usa copia exacta y estable para 404 y 422 aunque el cuerpo traiga message', () => {
    const cuerpo = { error: 'not_found', message: 'OP inexistente en \\\\servidor\\privado' };
    expect(mensajeErrorDescarga(404, cuerpo)).toBe(
      'No se encontró la orden. Verificá el N° de OP e intentá de nuevo.',
    );
    expect(mensajeErrorDescarga(422, cuerpo)).toBe(
      'La solicitud de exportación no es válida. Volvé al detalle de la OP e intentá de nuevo.',
    );
  });

  it('ningún copy filtra rutas, UNC ni variables de entorno', () => {
    const copias = [
      mensajeErrorDescarga(404),
      mensajeErrorDescarga(422),
      mensajeErrorDescarga(500),
      mensajeErrorDescarga(500, { error: 'plantilla_no_encontrada' }),
    ];
    for (const copia of copias) {
      for (const patron of FILTRADOS) expect(copia).not.toMatch(patron);
      expect(copia).not.toMatch(/message|plantilla\.xlsx|\/usr\/|\/var\//);
    }
  });
});
