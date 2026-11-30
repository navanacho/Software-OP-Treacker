import { randomUUID } from 'node:crypto';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Prisma, type PrismaClient } from '@prisma/client';
import { celdaUnica } from '../../src/features/exportacion/excel/xml.ts';
import { RUTA_PLANTILLA_OP } from './soporte.ts';

export const NOMBRE_PLANTILLA_OP = 'A - OP-MASTER.xlsx';

export interface EtapaSemilla {
  readonly nombre: string;
  readonly horasVendidas: string;
}

export interface HoraSemilla {
  readonly etapaIndice: number;
  readonly horas: string;
}

export interface MaterialSemillaOp {
  readonly tipo: 'MP' | 'INSUMOS' | 'TERCERIZADOS';
  readonly descripcion: string;
  readonly cantidad: string;
  readonly unidad: string | null;
  readonly nt?: string;
  readonly po?: string;
  readonly nroRemito?: string;
  readonly nroFactura?: string;
}

export interface OpcionesSemillaOp {
  readonly numeroOp: string;
  readonly nombreCliente: string;
  readonly codigoPlano: string | null;
  readonly descripcionPieza: string;
  readonly etapas: readonly EtapaSemilla[];
  readonly horas: readonly HoraSemilla[];
  readonly materiales: readonly MaterialSemillaOp[];
}

export interface SemillaOp {
  readonly ordenId: string;
}

export const SEMILLA_OP_C15: OpcionesSemillaOp = {
  numeroOp: 'OP-C15-001',
  nombreCliente: 'ACME Operativa S.A.',
  codigoPlano: 'PL-2026-045',
  descripcionPieza: 'Bomba a embolo J-30 SIAM',
  etapas: [
    { nombre: 'Desarme', horasVendidas: '4.00' },
    { nombre: 'Pintura', horasVendidas: '6.00' },
  ],
  horas: [
    { etapaIndice: 0, horas: '3.00' },
    { etapaIndice: 1, horas: '5.00' },
  ],
  materiales: [
    {
      tipo: 'MP',
      descripcion: 'Acero',
      cantidad: '2.0000',
      unidad: 'kg',
      nt: 'NT-INVENTADA',
      po: 'PO-INVENTADA',
      nroRemito: 'REMITO-INVENTADO',
      nroFactura: 'FACTURA-INVENTADA',
    },
    {
      tipo: 'INSUMOS',
      descripcion: 'Pintura',
      cantidad: '1.5000',
      unidad: 'l',
    },
  ],
};

export function prepararDirectorioPlantillasOp(): string {
  const directorio = mkdtempSync(join(tmpdir(), `velco-c15-pg-${randomUUID()}-`));
  copyFileSync(RUTA_PLANTILLA_OP, join(directorio, NOMBRE_PLANTILLA_OP));
  return directorio;
}

function fechaUtc(mes: number, dia: number): Date {
  return new Date(Date.UTC(2026, mes, dia, 8, 0, 0));
}

export function fechaDias(dias: number): Date {
  return fechaUtc(2, 1 + dias);
}

export function textoDeCelda(xml: string, referencia: string): string {
  const celda = celdaUnica(xml, referencia);
  const valor =
    celda.match(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/)?.[1] ??
    celda.match(/<v>([\s\S]*?)<\/v>/)?.[1] ??
    '';
  return valor
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export async function sembrarOp(
  prisma: PrismaClient,
  opciones: OpcionesSemillaOp,
): Promise<SemillaOp> {
  const cliente = await prisma.cliente.create({
    data: { nombre: opciones.nombreCliente },
  });
  const orden = await prisma.ordenTrabajo.create({
    data: {
      numeroOp: opciones.numeroOp,
      codigoPlano: opciones.codigoPlano,
      clienteId: cliente.id,
      descripcionPieza: opciones.descripcionPieza,
      fechaIngreso: fechaDias(0),
      fechaEntrega: fechaUtc(11, 15),
      montoVendido: new Prisma.Decimal('1000.00'),
    },
  });
  await prisma.etapaOrden.createMany({
    data: opciones.etapas.map((etapa, indice) => ({
      ordenId: orden.id,
      nombre: etapa.nombre,
      ordenSecuencia: indice + 1,
      completada: true,
      horasVendidas: new Prisma.Decimal(etapa.horasVendidas),
    })),
  });
  const etapas = await prisma.etapaOrden.findMany({
    where: { ordenId: orden.id },
    orderBy: { ordenSecuencia: 'asc' },
  });
  for (const [indice, hora] of opciones.horas.entries()) {
    const etapa = etapas[hora.etapaIndice];
    if (etapa === undefined) throw new Error(`etapa ${hora.etapaIndice} inexistente en la semilla`);
    await prisma.registroHora.create({
      data: {
        ordenId: orden.id,
        etapaId: etapa.id,
        operario: `Operario ${indice + 1}`,
        fecha: fechaDias(indice),
        horas: new Prisma.Decimal(hora.horas),
      },
    });
  }
  for (const [indice, material] of opciones.materiales.entries()) {
    await prisma.materialOrden.create({
      data: {
        id: `${orden.id.slice(0, 8)}-0000-4000-8000-${String(indice + 1).padStart(12, '0')}`,
        ordenId: orden.id,
        tipo: material.tipo,
        descripcion: material.descripcion,
        cantidad: new Prisma.Decimal(material.cantidad),
        unidad: material.unidad,
        costoUnitarioCotizado: new Prisma.Decimal('32.82'),
        costoUnitarioReal: null,
        nt: material.nt ?? null,
        po: material.po ?? null,
        nroRemito: material.nroRemito ?? null,
        nroFactura: material.nroFactura ?? null,
      },
    });
  }
  await prisma.configuracion.update({
    where: { id: 1 },
    data: { valorHoraEstandar: new Prisma.Decimal('0.00') },
  });
  return { ordenId: orden.id };
}
