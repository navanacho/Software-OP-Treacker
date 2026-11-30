import { describe, expect, it } from 'vitest';
import {
  ConsultaExportacionJSONSchema,
  ConsultaExportacionSchema,
  type ConsultaExportacion,
} from '../../src/features/exportacion/http/esquemas.ts';

describe('C-15/4 esquema de variante de exportación', () => {
  it('4.1 acepta costeo y op como variantes válidas', () => {
    const costeo = ConsultaExportacionSchema.safeParse({ variante: 'costeo' });
    const op = ConsultaExportacionSchema.safeParse({ variante: 'op' });

    expect(costeo.success).toBe(true);
    expect(op.success).toBe(true);
    if (!op.success) throw new Error('la variante op debe ser válida');
    const consulta: ConsultaExportacion = op.data;
    expect(consulta.variante).toBe('op');
  });

  it('4.1 rechaza otras variantes, variante ausente y claves extra', () => {
    expect(ConsultaExportacionSchema.safeParse({ variante: 'costeo-op' }).success).toBe(false);
    expect(ConsultaExportacionSchema.safeParse({ variante: 'OP' }).success).toBe(false);
    expect(ConsultaExportacionSchema.safeParse({ variante: '' }).success).toBe(false);
    expect(ConsultaExportacionSchema.safeParse({ variante: 1 }).success).toBe(false);
    expect(ConsultaExportacionSchema.safeParse({}).success).toBe(false);
    expect(ConsultaExportacionSchema.safeParse({ variante: 'op', extra: 'x' }).success).toBe(false);
  });

  it('4.1 el JSON Schema publica exactamente las dos variantes', () => {
    const texto = JSON.stringify(ConsultaExportacionJSONSchema);
    expect(texto).toContain('"enum":["costeo","op"]');
  });
});
