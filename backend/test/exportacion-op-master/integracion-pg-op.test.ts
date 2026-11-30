import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportOp } from '../../src/features/exportacion/application/exportOp.ts';
import { compararConDiffControlado } from '../../src/features/exportacion/excel/gate.ts';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo.ts';
import {
  exigirGateOp,
  verificarArtefactoImprimibleOp,
} from '../../src/features/exportacion/excel/op.ts';
import { nombreArchivoOp } from '../../src/features/exportacion/http/nombreDescarga.ts';
import {
  conAppReal,
  type ContextoAppReal,
  hayDocker,
} from '../tablero-read-api/ayuda.ts';
import {
  SEMILLA_OP_C15,
  prepararDirectorioPlantillasOp,
  sembrarOp,
  textoDeCelda,
  type OpcionesSemillaOp,
} from './soporte-pg.ts';
import { PIEZA_HOJA_OP, RUTA_PLANTILLA_OP, xmlPieza } from './soporte.ts';

const raiz = resolve(process.cwd(), '..');

const SEMILLA_OP_C15_B: OpcionesSemillaOp = {
  numeroOp: 'OP-C15-002',
  nombreCliente: 'Beta Metalúrgica Ltda.',
  codigoPlano: null,
  descripcionPieza: 'Bracket de soporte',
  etapas: [{ nombre: 'Mecanizado', horasVendidas: '2.00' }],
  horas: [{ etapaIndice: 0, horas: '1.50' }],
  materiales: [
    {
      tipo: 'TERCERIZADOS',
      descripcion: 'Rectificado',
      cantidad: '4.0000',
      unidad: 'UN',
    },
  ],
};

async function conPlantillasOp<T>(accion: (contexto: ContextoAppReal) => Promise<T>): Promise<T> {
  const directorio = prepararDirectorioPlantillasOp();
  vi.stubEnv('EXCEL_TEMPLATES_DIR', directorio);
  try {
    return await conAppReal(accion);
  } finally {
    rmSync(directorio, { recursive: true, force: true });
  }
}

async function instantaneoEstructura(contexto: ContextoAppReal): Promise<string> {
  const columnas = await contexto.prisma.$queryRaw<readonly { tabla: string; columna: string }[]>`
    SELECT table_name AS tabla, column_name AS columna
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position
  `;
  const filas = await contexto.prisma.$queryRaw<readonly { tabla: string; total: string }[]>`
    SELECT 'clientes' AS tabla, count(*)::text AS total FROM clientes
    UNION ALL SELECT 'configuracion', count(*)::text FROM configuracion
    UNION ALL SELECT 'etapas_orden', count(*)::text FROM etapas_orden
    UNION ALL SELECT 'materiales_orden', count(*)::text FROM materiales_orden
    UNION ALL SELECT 'ordenes_trabajo', count(*)::text FROM ordenes_trabajo
    UNION ALL SELECT 'registros_horas', count(*)::text FROM registros_horas
    ORDER BY tabla
  `;
  return JSON.stringify({ columnas, filas });
}

describe.skipIf(!hayDocker())('integración real de exportación operativa (C-15)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('5.1 RED: una OP persistida en PostgreSQL 18.7 descarga 200 con gate y artefacto imprimible conformes', async () => {
    await conPlantillasOp(async (contexto) => {
      const semilla = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const respuesta = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${semilla.ordenId}/export?variante=op`,
      });

      expect(respuesta.statusCode).toBe(200);
      expect(respuesta.headers['content-type']).toContain('spreadsheetml.sheet');
      expect(respuesta.headers['content-disposition']).toBe(
        `attachment; filename="${nombreArchivoOp(SEMILLA_OP_C15.numeroOp, SEMILLA_OP_C15.nombreCliente)}"`,
      );
      expect(Buffer.isBuffer(respuesta.rawPayload)).toBe(true);
      exigirGateOp(
        compararConDiffControlado('op', readFileSync(RUTA_PLANTILLA_OP), respuesta.rawPayload),
      );
      expect(verificarArtefactoImprimibleOp(respuesta.rawPayload).conforme).toBe(true);
      expect(await contexto.dependencias.horas.totalHorasReales(semilla.ordenId)).toBe('8.00');
    });
  }, 180_000);

  it('5.2 GREEN: el XLSX descargado conserva cliente, OP, plano, etapas y materiales reales sin inventar datos', async () => {
    await conPlantillasOp(async (contexto) => {
      const semilla = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const modelo = await exportOp(contexto.dependencias, semilla.ordenId, {
        incluirMargenes: false,
      });
      if (modelo === null || modelo.variante !== 'operativa') {
        throw new Error('el caso de uso no devolvió un modelo operativo');
      }
      expect(modelo.numeroOp).toBe(SEMILLA_OP_C15.numeroOp);
      expect(modelo.cliente).toBe(SEMILLA_OP_C15.nombreCliente);
      expect(modelo.codigoPlano).toBe(SEMILLA_OP_C15.codigoPlano);
      expect(modelo.descripcionPieza).toBe(SEMILLA_OP_C15.descripcionPieza);
      expect(modelo.fechaEntrega).toBe('2026-12-15');
      expect(modelo.rutaEtapas.map((etapa) => etapa.nombreEtapa)).toEqual([
        'Desarme',
        'Pintura',
      ]);
      expect(modelo.rutaEtapas[0]?.horasReales).toBe('3.00');
      expect(modelo.materiales).toHaveLength(2);

      const respuesta = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${semilla.ordenId}/export?variante=op`,
      });
      expect(respuesta.statusCode).toBe(200);
      const hoja = xmlPieza(respuesta.rawPayload, PIEZA_HOJA_OP);
      const mapa = mapearModeloACeldas(modelo);

      expect(textoDeCelda(hoja, 'D7')).toBe(mapa.numeroOp);
      expect(textoDeCelda(hoja, 'D10')).toBe(mapa.cliente);
      expect(textoDeCelda(hoja, 'D11')).toBe(mapa.descripcionPieza);
      expect(textoDeCelda(hoja, 'O10')).toBe(mapa.fechaEntrega);
      expect(textoDeCelda(hoja, 'O7')).toBe(`ID Plano: ${mapa.codigoPlano}`);
      expect(textoDeCelda(hoja, 'D17')).toBe('Desarme');
      expect(textoDeCelda(hoja, 'D18')).toBe('Pintura');
      expect(textoDeCelda(hoja, 'Q17')).toBe('3.00');
      expect(textoDeCelda(hoja, 'Q18')).toBe('5.00');
      expect(textoDeCelda(hoja, 'C49')).toBe('2.0000');
      expect(textoDeCelda(hoja, 'D49')).toBe('[MP] Acero');
      expect(textoDeCelda(hoja, 'C50')).toBe('1.5000');
      expect(textoDeCelda(hoja, 'D50')).toBe('[INSUMOS] Pintura');
      expect(hoja).not.toContain('NT-INVENTADA');
      expect(hoja).not.toContain('PO-INVENTADA');
      expect(hoja).not.toContain('REMITO-INVENTADO');
      expect(hoja).not.toContain('FACTURA-INVENTADA');
      expect(textoDeCelda(hoja, 'R49')).toBe('');
      expect(textoDeCelda(hoja, 'R50')).toBe('');
    });
  }, 180_000);

  it('5.3 RED: la ruta responde sin credenciales y no declara seguridad auth, PIN ni RBAC', async () => {
    await conPlantillasOp(async (contexto) => {
      const semilla = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const respuesta = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${semilla.ordenId}/export?variante=op`,
      });
      expect(respuesta.statusCode).toBe(200);
      const esquema = await contexto.app.swagger();
      const seguridad = (
        esquema as unknown as {
          components?: { securitySchemes?: Readonly<Record<string, unknown>> };
        }
      ).components?.securitySchemes ?? {};
      expect(Object.keys(seguridad)).toEqual([]);
      const codigo = [
        join(raiz, 'backend', 'src', 'features', 'exportacion', 'http', 'registrarRutas.ts'),
        join(raiz, 'backend', 'src', 'features', 'salud', 'http', 'app.ts'),
      ]
        .map((ruta) => readFileSync(ruta, 'utf8'))
        .join('\n');
      expect(/\b(auth|bearer|pin|rbac|password|token|role|permiso)\b/i.test(codigo)).toBe(false);
    });
  }, 180_000);

  it('5.4 RED: una descarga GET no modifica columnas ni filas y no crea artefactos de migración', async () => {
    await conPlantillasOp(async (contexto) => {
      const semilla = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const antes = await instantaneoEstructura(contexto);
      const respuesta = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${semilla.ordenId}/export?variante=op`,
      });
      const despues = await instantaneoEstructura(contexto);

      expect(respuesta.statusCode).toBe(200);
      expect(despues).toBe(antes);
      expect(antes).toContain('"tabla":"ordenes_trabajo"');
      expect(antes).not.toContain('"columna":"margen"');
      expect(antes).not.toContain('"columna":"avance"');
    });
  }, 180_000);

  it('5.1 TRIANGULATE 5.2 5.3 5.4: dos OPs reales con planos distintos exportan sin compartir estado ni persistir derivados', async () => {
    await conPlantillasOp(async (contexto) => {
      const primera = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const segunda = await sembrarOp(contexto.prisma, SEMILLA_OP_C15_B);
      const antes = await instantaneoEstructura(contexto);

      const respuestaPrimera = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${primera.ordenId}/export?variante=op`,
      });
      const respuestaSegunda = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${segunda.ordenId}/export?variante=op`,
      });

      expect(respuestaPrimera.statusCode).toBe(200);
      expect(respuestaSegunda.statusCode).toBe(200);
      expect(respuestaPrimera.headers['content-disposition']).toBe(
        'attachment; filename="OP_OP-C15-001_ACME Operativa S.A.xlsx"',
      );
      expect(respuestaSegunda.headers['content-disposition']).toBe(
        'attachment; filename="OP_OP-C15-002_Beta Metalurgica Ltda.xlsx"',
      );
      exigirGateOp(
        compararConDiffControlado('op', readFileSync(RUTA_PLANTILLA_OP), respuestaPrimera.rawPayload),
      );
      exigirGateOp(
        compararConDiffControlado('op', readFileSync(RUTA_PLANTILLA_OP), respuestaSegunda.rawPayload),
      );
      expect(verificarArtefactoImprimibleOp(respuestaPrimera.rawPayload).conforme).toBe(true);
      expect(verificarArtefactoImprimibleOp(respuestaSegunda.rawPayload).conforme).toBe(true);

      const modeloSegunda = await exportOp(contexto.dependencias, segunda.ordenId, {
        incluirMargenes: false,
      });
      if (modeloSegunda === null || modeloSegunda.variante !== 'operativa') {
        throw new Error('el caso de uso no devolvió un modelo operativo');
      }
      expect(modeloSegunda.codigoPlano).toBeNull();
      expect(modeloSegunda.descripcionPieza).toBe('Bracket de soporte');
      const hojaSegunda = xmlPieza(respuestaSegunda.rawPayload, PIEZA_HOJA_OP);
      expect(textoDeCelda(hojaSegunda, 'D7')).toBe('OP-C15-002');
      expect(textoDeCelda(hojaSegunda, 'D10')).toBe('Beta Metalúrgica Ltda.');
      expect(textoDeCelda(hojaSegunda, 'D11')).toBe('Bracket de soporte');
      expect(textoDeCelda(hojaSegunda, 'O7')).toBe('ID Plano: S/P');
      expect(textoDeCelda(hojaSegunda, 'D17')).toBe('Mecanizado');
      expect(textoDeCelda(hojaSegunda, 'Q17')).toBe('1.50');
      expect(textoDeCelda(hojaSegunda, 'C49')).toBe('4.0000');
      expect(textoDeCelda(hojaSegunda, 'D49')).toBe('[TERCERIZADOS] Rectificado');
      expect(hojaSegunda).not.toContain('PL-2026-045');
      expect(hojaSegunda).not.toContain('ACME Operativa');

      const esquema = await contexto.app.swagger();
      const seguridad = (
        esquema as unknown as {
          components?: { securitySchemes?: Readonly<Record<string, unknown>> };
        }
      ).components?.securitySchemes ?? {};
      expect(Object.keys(seguridad)).toEqual([]);
      expect(await instantaneoEstructura(contexto)).toBe(antes);
    });
  }, 180_000);

  it('5.2 PREPARACIÓN: guarda el XLSX real con hash y marcadores sin firma ni cotejo manual', async () => {
    const destino = join(tmpdir(), 'opencode', 'c15-op-master');
    mkdirSync(destino, { recursive: true });
    await conPlantillasOp(async (contexto) => {
      const semilla = await sembrarOp(contexto.prisma, SEMILLA_OP_C15);
      const respuesta = await contexto.app.inject({
        method: 'GET',
        url: `/api/ops/${semilla.ordenId}/export?variante=op`,
      });
      expect(respuesta.statusCode).toBe(200);
      const nombre = nombreArchivoOp(SEMILLA_OP_C15.numeroOp, SEMILLA_OP_C15.nombreCliente);
      const ruta = join(destino, nombre);
      writeFileSync(ruta, respuesta.rawPayload);
      const sha256 = createHash('sha256').update(respuesta.rawPayload).digest('hex').toUpperCase();
      const resumen = [
        `archivo: ${ruta}`,
        `sha256: ${sha256}`,
        `numeroOp: ${SEMILLA_OP_C15.numeroOp}`,
        `cliente: ${SEMILLA_OP_C15.nombreCliente}`,
        `codigoPlano: ${SEMILLA_OP_C15.codigoPlano}`,
        'areaImpresion: PENDIENTE_PASO_MANUAL',
        'firma: SIN FIRMA',
        'cotejoConVelco: PENDIENTE_PASO_MANUAL',
        'aperturaExcel: NO VERIFICADA',
      ].join('\n');
      writeFileSync(join(destino, 'resumen-verificacion.txt'), resumen, 'utf8');

      const escrito = readFileSync(join(destino, 'resumen-verificacion.txt'), 'utf8');
      expect(escrito).toContain(`sha256: ${sha256}`);
      for (const marcador of [
        'firma: SIN FIRMA',
        'cotejoConVelco: PENDIENTE_PASO_MANUAL',
        'aperturaExcel: NO VERIFICADA',
      ]) {
        expect(escrito).toContain(marcador);
      }
      expect(sha256).toMatch(/^[0-9A-F]{64}$/);
    });
  }, 180_000);
});
