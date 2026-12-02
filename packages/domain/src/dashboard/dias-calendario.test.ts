import { describe, expect, it } from 'vitest';
import { diasCalendarioEntre } from './dias-calendario.ts';

describe('C-17 días de calendario RN-DASH-02', () => {
  it('cuenta los días entre dos fechas de planificación (RN-DASH-02)', () => {
    expect(diasCalendarioEntre('2026-03-01', '2026-03-11')).toBe(10);
    expect(diasCalendarioEntre('2026-01-31', '2026-02-01')).toBe(1);
  });

  it('cruza el límite de año y respeta los años bisiestos (RN-DASH-02)', () => {
    expect(diasCalendarioEntre('2025-12-31', '2026-01-01')).toBe(1);
    expect(diasCalendarioEntre('2024-02-28', '2024-03-01')).toBe(2);
    expect(diasCalendarioEntre('2023-02-28', '2023-03-01')).toBe(1);
  });

  it('no depende de la zona horaria del proceso en cambios de horario (RN-DASH-02)', () => {
    expect(diasCalendarioEntre('2026-03-08', '2026-03-09')).toBe(1);
    expect(diasCalendarioEntre('2026-11-01', '2026-11-02')).toBe(1);
  });

  it('devuelve cero para la misma fecha y negativo si el orden se invierte (RN-DASH-02)', () => {
    expect(diasCalendarioEntre('2026-03-11', '2026-03-11')).toBe(0);
    expect(diasCalendarioEntre('2026-03-11', '2026-03-01')).toBe(-10);
  });

  it('devuelve cero ante fechas inválidas sin lanzar excepción (RN-GLOBAL-03)', () => {
    expect(diasCalendarioEntre('2026-02-30', '2026-03-01')).toBe(0);
    expect(diasCalendarioEntre('2026-13-01', '2026-03-01')).toBe(0);
    expect(diasCalendarioEntre('fecha', '2026-03-01')).toBe(0);
    expect(diasCalendarioEntre('2026-03-01', '2026-1-1')).toBe(0);
  });
});
