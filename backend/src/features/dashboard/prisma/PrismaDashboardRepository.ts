import type { PrismaClient } from '@prisma/client';
import type { DashboardRepository, OrdenDashboard } from '../application/ports/DashboardRepository.ts';

function fechaIso(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export class PrismaDashboardRepository implements DashboardRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async listarParaDashboard(): Promise<readonly OrdenDashboard[]> {
    const filas = await this.prisma.ordenTrabajo.findMany({
      include: {
        cliente: true,
        etapas: { orderBy: { ordenSecuencia: 'asc' } },
        registrosHoras: { select: { etapaId: true, horas: true } },
        materiales: { select: { cantidad: true, costoUnitarioCotizado: true, costoUnitarioReal: true } },
      },
    });

    return filas.map((fila) => ({
      orden: {
        id: fila.id,
        numeroOp: fila.numeroOp,
        codigoPlano: fila.codigoPlano ?? null,
        clienteId: fila.clienteId,
        descripcionPieza: fila.descripcionPieza,
        fechaIngreso: fechaIso(fila.fechaIngreso),
        fechaEntrega: fechaIso(fila.fechaEntrega),
        montoVendido: fila.montoVendido.toFixed(2),
        observaciones: fila.observaciones,
        createdAt: fila.createdAt.toISOString(),
        updatedAt: fila.updatedAt.toISOString(),
      },
      clienteNombre: fila.cliente?.nombre ?? null,
      etapas: fila.etapas.map((etapa) => ({
        id: etapa.id,
        ordenId: etapa.ordenId,
        nombre: etapa.nombre,
        ordenSecuencia: etapa.ordenSecuencia,
        completada: etapa.completada,
        horasVendidas: etapa.horasVendidas.toFixed(2),
      })),
      partesHoras: fila.registrosHoras.map((hora) => ({
        etapaId: hora.etapaId ?? null,
        horas: hora.horas.toFixed(2),
      })),
      materiales: fila.materiales.map((material) => ({
        cantidad: material.cantidad.toFixed(4),
        costoUnitarioCotizado: material.costoUnitarioCotizado.toFixed(2),
        costoUnitarioReal: material.costoUnitarioReal ? material.costoUnitarioReal.toFixed(2) : null,
      })),
    }));
  }
}
