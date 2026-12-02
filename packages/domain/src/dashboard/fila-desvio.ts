import type { EstadoSemaforo } from '../costos/contrato.ts';
import { restar } from '../decimal/operaciones.ts';
import type { EtapaOrden } from '../etapas/contrato.ts';
import { calcularDesvioHoras } from '../horas/reglas.ts';
import type { ItemMaterialMargen } from '../margen/reglas.ts';
import { costoMaterialReal, margenReal } from '../margen/reglas.ts';
import type { OrdenTrabajo } from '../ordenes/contrato.ts';
import type { ContextoTarjeta } from '../ordenes/tarjeta.ts';
import { construirTarjetaOrden } from '../ordenes/tarjeta.ts';

export interface ContextoFilaDesvio extends ContextoTarjeta {
  readonly valorHoraEstandar: string;
}

export interface EntradaFilaDesvioOp {
  readonly orden: OrdenTrabajo;
  readonly etapas: readonly EtapaOrden[];
  readonly partesHoras: readonly string[];
  readonly materiales: readonly ItemMaterialMargen[];
  readonly contexto: ContextoFilaDesvio;
}

export interface FilaDesvioOp {
  readonly numeroOp: string;
  readonly codigoPlano: string | null;
  readonly cliente: string | null;
  readonly estado: EstadoSemaforo;
  readonly horasVendidas: string;
  readonly horasReales: string;
  readonly desvioHoras: string;
  readonly desvioPorcentaje: string | null;
  readonly margenNeto: string;
}

export function filaDesvioOp(entrada: EntradaFilaDesvioOp): FilaDesvioOp {
  const tarjeta = construirTarjetaOrden(entrada.orden, entrada.etapas, entrada.contexto, entrada.partesHoras);
  const desvioPorcentaje =
    tarjeta.porcentajeConsumo === null ? null : restar('100.00', tarjeta.porcentajeConsumo);
  const margenNeto = margenReal({
    montoVendido: entrada.orden.montoVendido,
    horasRealesTotales: tarjeta.horasRealesTotales,
    costoMaterialesReal: costoMaterialReal(entrada.materiales),
    valorHoraEstandar: entrada.contexto.valorHoraEstandar,
  });
  return {
    numeroOp: tarjeta.numeroOp,
    codigoPlano: tarjeta.codigoPlano,
    cliente: tarjeta.clienteNombre,
    estado: tarjeta.semaforo,
    horasVendidas: tarjeta.horasVendidasTotales,
    horasReales: tarjeta.horasRealesTotales,
    desvioHoras: calcularDesvioHoras([tarjeta.horasVendidasTotales], [tarjeta.horasRealesTotales]),
    desvioPorcentaje,
    margenNeto,
  };
}
