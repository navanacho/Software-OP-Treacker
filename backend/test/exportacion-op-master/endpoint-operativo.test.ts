import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { MaterialOrden } from '@velco/domain';
import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { exportOp } from '../../src/features/exportacion/application/exportOp.ts';
import { contarFilasMaquinas, generarOp } from '../../src/features/exportacion/excel/op.ts';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo.ts';
import { nombreArchivoOp } from '../../src/features/exportacion/http/nombreDescarga.ts';
import { registrarRutasExportacion } from '../../src/features/exportacion/http/registrarRutas.ts';
import { buildApp } from '../../src/features/salud/http/app.ts';
import { leerPlantilla, rutaPlantilla } from '../excel-template-spike/soporte.ts';
import {
  configuracionPrueba,
  crearCliente,
  crearConfiguracion,
  crearDependenciasFalsas,
  crearEtapas,
  crearOrden,
  crearRegistroHora,
} from '../tablero-read-api/fixtures.ts';

const OP_ID = '33333333-3333-4333-8333-333333333333';
const PLANTILLA_OP = 'A - OP-MASTER.xlsx';
const PLANTILLA_COSTEO = 'MASTER COSTEO NUEVO.xlsx';

const material: MaterialOrden = {
  id: 'mat-1',
  ordenId: OP_ID,
  tipo: 'MP',
  descripcion: 'Acero',
  cantidad: '2.0000',
  unidad: 'kg',
  costoUnitarioCotizado: '32.8250',
  costoUnitarioReal: '50.0000',
  nroRemito: null,
  nroFactura: null,
  nt: null,
  po: null,
};

function prepararDirectorio(conPlantilla: boolean): string {
  const directorio = mkdtempSync(join(tmpdir(), `velco-c15-op-${Date.now()}-`));
  if (conPlantilla) {
    copyFileSync(rutaPlantilla(PLANTILLA_OP), join(directorio, PLANTILLA_OP));
  }
  return directorio;
}

function dependenciasConOp(materiales: readonly MaterialOrden[] = [material]) {
  const falso = crearDependenciasFalsas({
    ops: [
      crearOrden({
        id: OP_ID,
        numeroOp: 'OT-1001',
        clienteId: 'cli-1',
        codigoPlano: 'PL-2026-045',
        descripcionPieza: 'Bomba a embolo J-30 SIAM',
        fechaEntrega: '2026-12-15',
        montoVendido: '1000.00',
      }),
    ],
    etapas: crearEtapas(['Corte', 'Soldadura'], OP_ID),
    horas: [
      crearRegistroHora({
        ordenId: OP_ID,
        etapaId: `${OP_ID}-etapa-1`,
        horas: '2.50',
      }),
    ],
    clientes: [crearCliente({ id: 'cli-1', nombre: 'Ácme S.A.' })],
    configuracion: crearConfiguracion({ valorHoraEstandar: '32.8250' }),
  });
  return {
    ...falso.dependencias,
    materiales: {
      ...falso.dependencias.materiales,
      listarPorOrden: async () => materiales,
    },
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('C-15/4 nombre de descarga operativa', () => {
  it('4.8 RED el nombre saneado de la OP usa el prefijo OP', () => {
    expect(nombreArchivoOp('OT-1001', 'Ácme S.A.')).toBe('OP_OT-1001_Acme S.A.xlsx');
    expect(nombreArchivoOp('  /:*? ', '   ')).toBe('OP_OT_cliente.xlsx');
  });
});

describe('C-15/4 contrato HTTP de la variante operativa', () => {
  it('4.5 sin A - OP-MASTER.xlsx responde 500 tipado sin descarga parcial', async () => {
    const directorio = prepararDirectorio(false);
    vi.stubEnv('EXCEL_TEMPLATES_DIR', directorio);
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${OP_ID}/export?variante=op`,
      });

      expect(respuesta.statusCode).toBe(500);
      const cuerpo = respuesta.json<{ error?: string; message?: string }>();
      expect(cuerpo.error).toBe('plantilla_no_encontrada');
      expect(cuerpo.message).toContain(PLANTILLA_OP);
      expect(cuerpo.message).not.toContain(PLANTILLA_COSTEO);
      expect(respuesta.headers['content-disposition']).toBeUndefined();
      expect(respuesta.headers['content-type']).toContain('application/json');
    } finally {
      await app.close();
      rmSync(directorio, { recursive: true, force: true });
    }
  });

  it('4.8 TRIANGULATE la descarga OP responde 200 con el nombre saneado y sin margen', async () => {
    const directorio = prepararDirectorio(true);
    vi.stubEnv('EXCEL_TEMPLATES_DIR', directorio);
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${OP_ID}/export?variante=op`,
      });

      expect(respuesta.statusCode).toBe(200);
      expect(respuesta.headers['content-type']).toContain(
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      const descarga = String(respuesta.headers['content-disposition']);
      expect(descarga).toContain(nombreArchivoOp('OT-1001', 'Ácme S.A.'));
      expect(descarga).not.toContain('COSTEO_');
      expect(respuesta.rawPayload.subarray(0, 2).toString('utf8')).toBe('PK');
    } finally {
      await app.close();
      rmSync(directorio, { recursive: true, force: true });
    }
  });

  it('4.9 OP inexistente responde 404 sin descarga', async () => {
    vi.stubEnv('EXCEL_TEMPLATES_DIR', prepararDirectorio(true));
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const idInexistente = '99999999-9999-4999-8999-999999999999';
      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${idInexistente}/export?variante=op`,
      });
      expect(respuesta.statusCode).toBe(404);
      expect(respuesta.json()).toEqual({ error: 'not_found', message: `OP ${idInexistente} inexistente` });
      expect(respuesta.headers['content-disposition']).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it('4.9 variante inválida responde 422 sin descarga', async () => {
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${OP_ID}/export?variante=costeo-op`,
      });
      expect(respuesta.statusCode).toBe(422);
      expect(respuesta.json()).toMatchObject({ error: 'validation_error' });
      expect(respuesta.headers['content-disposition']).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it('4.9 TRIANGULATE la descarga OP es byte a byte la plantilla oficial generada', async () => {
    const directorio = prepararDirectorio(true);
    vi.stubEnv('EXCEL_TEMPLATES_DIR', directorio);
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${OP_ID}/export?variante=op`,
      });
      const dependencias = dependenciasConOp();
      const modelo = await exportOp(dependencias, OP_ID, { incluirMargenes: false });
      if (modelo === null) throw new Error('se esperaba un modelo operativo');
      const original = leerPlantilla(PLANTILLA_OP);
      const esperado = generarOp(
        original,
        mapearModeloACeldas(modelo),
        modelo.variante === 'operativa' ? modelo.codigoPlano : null,
        original,
        contarFilasMaquinas(original),
      );
      expect(respuesta.statusCode).toBe(200);
      expect(respuesta.rawPayload.equals(esperado)).toBe(true);
      expect(modelo.variante === 'operativa' && 'costos' in modelo).toBe(false);
    } finally {
      await app.close();
      rmSync(directorio, { recursive: true, force: true });
    }
  });

  it('4.7 registrar las rutas no consulta la configuración; la factory se invoca en el handler', async () => {
    vi.stubEnv('EXCEL_TEMPLATES_DIR', undefined);
    let invocaciones = 0;
    const app = Fastify({ logger: false });
    registrarRutasExportacion(app, dependenciasConOp(), () => {
      invocaciones += 1;
      throw new Error('EXCEL_TEMPLATES_DIR no está configurado');
    });
    try {
      expect(invocaciones).toBe(0);
      expect(app.hasRoute({ method: 'GET', url: '/api/ops/:id/export' })).toBe(true);

      const respuesta = await app.inject({
        method: 'GET',
        url: `/api/ops/${OP_ID}/export?variante=op`,
      });

      expect(invocaciones).toBe(1);
      expect(respuesta.statusCode).toBe(500);
      expect(respuesta.json()).toEqual({
        error: 'plantilla_no_encontrada',
        message: `No se encontró la plantilla oficial ${PLANTILLA_OP} en el directorio configurado.`,
      });
      expect(respuesta.headers['content-disposition']).toBeUndefined();
    } finally {
      await app.close();
    }
  });

  it('4.7 TRIANGULATE sin EXCEL_TEMPLATES_DIR la app se construye y cada variante nombra su plantilla', async () => {
    vi.stubEnv('EXCEL_TEMPLATES_DIR', undefined);
    vi.stubEnv('EXCEL_UNC_BASE', '\\\\servidor\\privado\\Excel');
    const app = await buildApp(configuracionPrueba(), dependenciasConOp());
    try {
      const salud = await app.inject({ method: 'GET', url: '/api/health' });
      expect(salud.statusCode).toBe(200);

      for (const [variante, plantilla] of [
        ['op', PLANTILLA_OP],
        ['costeo', PLANTILLA_COSTEO],
      ] as const) {
        const respuesta = await app.inject({
          method: 'GET',
          url: `/api/ops/${OP_ID}/export?variante=${variante}`,
        });
        const cuerpo = respuesta.json<{ error?: string; message?: string }>();
        expect(respuesta.statusCode).toBe(500);
        expect(cuerpo.error).toBe('plantilla_no_encontrada');
        expect(cuerpo.message).toContain(plantilla);
        expect(respuesta.headers['content-disposition']).toBeUndefined();
        for (const secreto of [
          'EXCEL_TEMPLATES_DIR',
          'EXCEL_UNC_BASE',
          '\\\\servidor',
          '\\\\servidor\\privado\\Excel',
        ]) {
          expect(respuesta.rawPayload.toString('utf8')).not.toContain(secreto);
        }
      }
    } finally {
      await app.close();
    }
  });
});
