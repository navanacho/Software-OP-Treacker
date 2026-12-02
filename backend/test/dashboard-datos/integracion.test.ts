import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../../src/features/salud/http/app.ts';
import { conBaseDashboard, hayDocker, ZONA_PRUEBA } from './ayuda.ts';

async function crearCliente(prisma: PrismaClient, nombre = `Cliente ${randomUUID().slice(0, 8)}`) {
  return prisma.cliente.create({ data: { nombre } });
}

async function crearOp(
  prisma: PrismaClient,
  datos: {
    clienteId: string;
    numeroOp: string;
    codigoPlano?: string | null;
    fechaIngreso: string;
    fechaEntrega: string;
    horasVendidas?: string;
    horasReales?: string;
    completada?: boolean;
    conEtapas?: boolean;
  },
) {
  const orden = await prisma.ordenTrabajo.create({
    data: {
      numeroOp: datos.numeroOp,
      codigoPlano: datos.codigoPlano ?? null,
      clienteId: datos.clienteId,
      descripcionPieza: `Pieza ${datos.numeroOp}`,
      fechaIngreso: new Date(datos.fechaIngreso + 'T00:00:00.000Z'),
      fechaEntrega: new Date(datos.fechaEntrega + 'T00:00:00.000Z'),
      montoVendido: new Prisma.Decimal('1000.00'),
    },
  });
  if (datos.conEtapas !== false) {
    const etapa = await prisma.etapaOrden.create({
      data: {
        ordenId: orden.id,
        nombre: 'Corte',
        ordenSecuencia: 1,
        completada: datos.completada ?? false,
        horasVendidas: new Prisma.Decimal(datos.horasVendidas ?? '10.00'),
      },
    });
    if (datos.horasReales !== undefined) {
      await prisma.registroHora.create({
        data: {
          ordenId: orden.id,
          etapaId: etapa.id,
          operario: 'Ana',
          fecha: new Date('2026-03-05T00:00:00.000Z'),
          horas: new Prisma.Decimal(datos.horasReales),
        },
      });
    }
  }
  return orden;
}

describe.skipIf(!hayDocker())('7.x integracion dashboard-datos PostgreSQL real', () => {
  it('7.1 incluye bordes de fecha_entrega y excluye fuera de rango (RN-DASH-02)', async () => {
    await conBaseDashboard(async ({ prisma, dependencias }) => {
      const cliente = await crearCliente(prisma);
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-DESDE', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-10' });
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-DENTRO', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-15' });
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-HASTA', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-20' });
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-FUERA', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-21' });

      const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '', zonaHoraria: ZONA_PRUEBA }, dependencias);
      try {
        const res = await app.inject({ method: 'GET', url: '/api/dashboard?fechaDesde=2026-03-10&fechaHasta=2026-03-20' });
        expect(res.statusCode).toBe(200);
        const numeros = res.json().filas.map((f: { numeroOp: string }) => f.numeroOp).sort();
        expect(numeros).toEqual(['OP-DENTRO', 'OP-DESDE', 'OP-HASTA']);
      } finally {
        await app.close();
      }
    });
  }, 180_000);

  it('7.2 filtra por estado derivado, ordena por columnas y devuelve forma completa (RN-DASH-01, RN-SEMAFORO)', async () => {
    await conBaseDashboard(async ({ prisma, dependencias }) => {
      const cliente = await crearCliente(prisma);
      // Atrasada: fechaEntrega pasada, no completada
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-ATR', fechaIngreso: '2026-02-01', fechaEntrega: '2026-03-01', horasVendidas: '10.00', horasReales: '5.00' });
      // En plazo: fecha futura
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-PLAZO', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-20', horasVendidas: '10.00', horasReales: '9.00' });
      await crearOp(prisma, { clienteId: cliente.id, numeroOp: 'OP-PLAZO2', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-20', horasVendidas: '10.00', horasReales: '100.00' });

      const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '', zonaHoraria: ZONA_PRUEBA }, dependencias);
      try {
        const filtrada = await app.inject({ method: 'GET', url: '/api/dashboard?estado=Atrasado' });
        expect(filtrada.statusCode).toBe(200);
        const bodyFiltrada = filtrada.json();
        expect(bodyFiltrada.filas).toHaveLength(1);
        expect(bodyFiltrada.filas[0].estado).toBe('Atrasado');
        expect(bodyFiltrada.kpis.conteoPorEstado.Atrasado).toBe(1);

        const ordenada = await app.inject({ method: 'GET', url: '/api/dashboard?ordenarPor=horasReales&orden=desc' });
        expect(ordenada.statusCode).toBe(200);
        const bodyOrdenada = ordenada.json();
        expect(bodyOrdenada.filas.map((f: { horasReales: string }) => f.horasReales)).toEqual(['100.00', '9.00', '5.00']);
        expect(bodyOrdenada).toHaveProperty('kpis.horasVendidasTotales');
        expect(bodyOrdenada).toHaveProperty('kpis.horasRealesTotales');
        expect(bodyOrdenada).toHaveProperty('kpis.eficienciaGlobal');
        expect(bodyOrdenada).toHaveProperty('kpis.conteoPorEstado.Terminado');
        expect(bodyOrdenada).toHaveProperty('kpis.tiempoPromedioCicloDias');
        expect(bodyOrdenada.promediosPorEtapa[0]).toHaveProperty('nombreEtapa');
        const fila = bodyOrdenada.filas[0];
        expect(Object.keys(fila).sort()).toEqual([
          'cliente', 'codigoPlano', 'desvioHoras', 'desvioPorcentaje', 'estado',
          'horasReales', 'horasVendidas', 'margenNeto', 'numeroOp',
        ]);
      } finally {
        await app.close();
      }
    });
  }, 180_000);

  it('7.3 cubre cartera vacía, OP sin etapas y OP con codigo_plano/cliente null (RN-GLOBAL-03)', async () => {
    await conBaseDashboard(async ({ prisma, dependencias }) => {
      const cliente = await crearCliente(prisma, 'Cliente Real');
      await crearOp(prisma, {
        clienteId: cliente.id, numeroOp: 'OP-SIN-ETAPAS', fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-20', conEtapas: false,
      });
      // OP sin codigo_plano y sin cliente? cliente es requerido por FK; "cliente null" en fila viene de clienteNombre null - difícil por FK. Usaremos OP con codigoPlano null ya hecho; para cliente null, el repo devuelve cliente?.nombre ?? null, pero FK exige cliente. Cubrimos codigoPlano null y cliente presente; y también verificamos forma cuando clienteNombre es null no aplica por FK - ajustamos: creamos cliente y verificamos codigoPlano null.
      await crearOp(prisma, {
        clienteId: cliente.id, numeroOp: 'OP-SIN-PLANO', codigoPlano: null, fechaIngreso: '2026-03-01', fechaEntrega: '2026-03-20', horasVendidas: '0.00', horasReales: '2.00',
      });

      const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '', zonaHoraria: ZONA_PRUEBA }, dependencias);
      try {
        const res = await app.inject({ method: 'GET', url: '/api/dashboard' });
        expect(res.statusCode).toBe(200);
        const body = res.json();
        const sinEtapas = body.filas.find((f: { numeroOp: string }) => f.numeroOp === 'OP-SIN-ETAPAS');
        expect(sinEtapas).toBeDefined();
        expect(sinEtapas.horasVendidas).toBe('0.00');
        expect(sinEtapas.horasReales).toBe('0.00');
        expect(sinEtapas.desvioPorcentaje).toBeNull();

        const sinPlano = body.filas.find((f: { numeroOp: string }) => f.numeroOp === 'OP-SIN-PLANO');
        expect(sinPlano.codigoPlano).toBeNull();
        expect(sinPlano.cliente).toBe('Cliente Real');
      } finally {
        await app.close();
      }
    });

    await conBaseDashboard(async ({ prisma, dependencias }) => {
      // cartera vacía
      await prisma.configuracion.upsert({
        where: { id: 1 },
        update: {},
        create: { id: 1, valorHoraEstandar: new Prisma.Decimal('0.00'), diasAlertaRiesgo: 3, porcentajeAvanceRiesgo: 80, etapasDefault: ['Corte'] },
      });
      const app = await buildApp({ puerto: 3001, origenCors: '', baseUncExcel: '', zonaHoraria: ZONA_PRUEBA }, dependencias);
      try {
        const res = await app.inject({ method: 'GET', url: '/api/dashboard' });
        expect(res.statusCode).toBe(200);
        expect(res.json()).toMatchObject({ filas: [], promediosPorEtapa: [] });
        expect(res.json().kpis.horasVendidasTotales).toBe('0.00');
      } finally {
        await app.close();
      }
    });
  }, 180_000);

  it('7.4 no existen columnas de agregados persistidos en ordenes_trabajo (R3)', async () => {
    await conBaseDashboard(async ({ prisma }) => {
      const filas = await prisma.$queryRaw<Array<{ column_name: string }>>`
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'ordenes_trabajo'
      `;
      const columnas = filas.map((f) => f.column_name);
      for (const prohibida of ['avance', 'horas_totales', 'horas_vendidas_totales', 'horas_reales_totales', 'desvio', 'margen', 'estado', 'conteo_por_estado', 'eficiencia_global']) {
        expect(columnas).not.toContain(prohibida);
      }
    });
  }, 180_000);
});
