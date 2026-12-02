import { describe, expect, it } from 'vitest';
import { ConsultaDashboardSchema } from '../../src/features/dashboard/http/esquemas.ts';

describe('6.3 esquemas dashboard', () => {
  it('acepta consulta vacía con defaults aplicados en ruta/caso de uso', () => {
    expect(ConsultaDashboardSchema.safeParse({}).success).toBe(true);
  });

  it('acepta fechas válidas, estado, ordenarPor y orden', () => {
    const resultado = ConsultaDashboardSchema.safeParse({
      fechaDesde: '2026-03-01',
      fechaHasta: '2026-03-31',
      estado: 'Atrasado',
      ordenarPor: 'horasReales',
      orden: 'desc',
    });
    expect(resultado.success).toBe(true);
  });

  it('rechaza rango invertido con 422-semántico (Zod error)', () => {
    const resultado = ConsultaDashboardSchema.safeParse({
      fechaDesde: '2026-03-31',
      fechaHasta: '2026-03-01',
    });
    expect(resultado.success).toBe(false);
  });

  it('rechaza estado inválido', () => {
    const resultado = ConsultaDashboardSchema.safeParse({ estado: 'Desconocido' });
    expect(resultado.success).toBe(false);
  });

  it('rechaza ordenarPor inválido', () => {
    const resultado = ConsultaDashboardSchema.safeParse({ ordenarPor: 'margen' });
    expect(resultado.success).toBe(false);
  });

  it('rechaza fecha calendario inválida', () => {
    const resultado = ConsultaDashboardSchema.safeParse({ fechaDesde: '2026-02-30' });
    expect(resultado.success).toBe(false);
  });
});
