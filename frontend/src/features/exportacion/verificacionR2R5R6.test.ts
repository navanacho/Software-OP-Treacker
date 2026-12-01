import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FUENTES = [
  'src/features/exportacion/BotonesDescargaOp.tsx',
  'src/features/exportacion/VistaImpresionOp.tsx',
  'src/features/exportacion/modeloVistaImpresion.ts',
  'src/features/exportacion/mensajeErrorDescarga.ts',
  'src/features/exportacion/nombreDesdeContentDisposition.ts',
  'src/features/exportacion/hooks/useDescargarExportacion.ts',
  'src/features/ordenes/DetalleOpPage.tsx',
  'src/features/tablero/TableroPage.tsx',
  'src/features/tablero/components/TarjetaOrden.tsx',
  'src/features/tablero/components/TarjetaOrdenContenedor.tsx',
];

function contenido(ruta: string): string {
  return readFileSync(resolve(process.cwd(), ruta), 'utf8');
}

describe('verificación R2/R5/R6 (C-16)', () => {
  it('no importa Fastify, Prisma ni exceljs y no usa any', () => {
    for (const ruta of FUENTES) {
      const codigo = contenido(ruta);
      expect(codigo, ruta).not.toMatch(/from\s+['"](?:fastify|prisma|@prisma\/client|exceljs)['"]/);
      expect(codigo, ruta).not.toMatch(/:\s*any\b|\bas\s+any\b/);
    }
  });

  it('no genera ni ensambla un libro de Excel en el navegador', () => {
    for (const ruta of FUENTES) {
      const codigo = contenido(ruta);
      expect(codigo, ruta).not.toMatch(/new\s+Workbook|addWorksheet|writeFile|writeBuffer|ExcelJS/);
    }
  });

  it('no introduce auth, PIN ni RBAC', () => {
    for (const ruta of FUENTES) {
      const codigo = contenido(ruta);
      expect(codigo, ruta).not.toMatch(/\bPIN\b|password|contraseña|\bRBAC\b|autenticaci[oó]n|\blogin\b/i);
    }
  });

  it('no expone rutas del servidor ni la UNC en los mensajes de la feature', () => {
    for (const ruta of FUENTES) {
      const codigo = contenido(ruta);
      expect(codigo, ruta).not.toMatch(/EXCEL_TEMPLATES_DIR|EXCEL_UNC_BASE|\\\\[A-Za-z]|[A-Za-z]:\\\\/);
    }
  });
});
