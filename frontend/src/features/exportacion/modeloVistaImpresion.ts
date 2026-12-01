import type { DetalleOpDTO, MaterialDetalleDTO } from '../../shared/domain-client/tipos.ts';

export interface EtapaVistaImpresion {
  readonly nombreEtapa: string;
  readonly horasReales: string;
}

export interface MaterialVistaImpresion {
  readonly tipo: MaterialDetalleDTO['tipo'];
  readonly descripcion: string;
  readonly cantidad: string;
  readonly unidad: string | null;
}

export interface VistaImpresionOp {
  readonly numeroOp: string;
  readonly cliente: string | null;
  readonly descripcionPieza: string;
  readonly codigoPlano: string;
  readonly fechaEntrega: string;
  readonly rutaEtapas: readonly EtapaVistaImpresion[];
  readonly materiales: readonly MaterialVistaImpresion[];
}

export function proyectarVistaImpresion(detalle: DetalleOpDTO): VistaImpresionOp {
  return {
    numeroOp: detalle.numeroOp,
    cliente: detalle.clienteNombre,
    descripcionPieza: detalle.descripcionPieza,
    codigoPlano: detalle.codigoPlano ?? 'ID Plano: S/P',
    fechaEntrega: detalle.fechaEntrega,
    rutaEtapas: detalle.comparativaPorEtapa.map((fila) => ({
      nombreEtapa: fila.nombreEtapa,
      horasReales: fila.horasReales,
    })),
    materiales: detalle.materiales.map((material) => ({
      tipo: material.tipo,
      descripcion: material.descripcion,
      cantidad: material.cantidad,
      unidad: material.unidad,
    })),
  };
}
