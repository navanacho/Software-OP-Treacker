import {
  calcularKpisGlobales,
  comparativaPorEtapa,
  construirTarjetaOrden,
  filaDesvioOp,
  ordenarFilasDesvio,
  promedioPorEtapa,
  type ClaveOrdenDesvio,
  type DireccionOrden,
  type EstadoSemaforo,
  type FilaDesvioOp,
  type FilaPromedioPorEtapa,
  type KpisGlobales,
} from '@velco/domain';
import type { DependenciasApi } from '../../../shared/dependencias.ts';
import { contextoTarjeta } from '../../configuracion/application/contextoTarjeta.ts';

export interface FiltrosDashboard {
  readonly fechaDesde?: string | undefined;
  readonly fechaHasta?: string | undefined;
  readonly estado?: EstadoSemaforo | undefined;
  readonly ordenarPor?: ClaveOrdenDesvio | undefined;
  readonly orden?: DireccionOrden | undefined;
}

export interface RespuestaDashboard {
  readonly kpis: KpisGlobales;
  readonly promediosPorEtapa: readonly FilaPromedioPorEtapa[];
  readonly filas: readonly FilaDesvioOp[];
}

function cumpleFiltroFecha(fechaEntrega: string, filtros: FiltrosDashboard): boolean {
  if (filtros.fechaDesde !== undefined && fechaEntrega < filtros.fechaDesde) return false;
  if (filtros.fechaHasta !== undefined && fechaEntrega > filtros.fechaHasta) return false;
  return true;
}

export async function getDashboard(
  dependencias: Pick<DependenciasApi, 'dashboard' | 'configuracion' | 'reloj' | 'zonaHoraria'>,
  filtros: FiltrosDashboard,
): Promise<RespuestaDashboard> {
  const ordenes = await dependencias.dashboard.listarParaDashboard();
  const contexto = await contextoTarjeta({
    configuracion: dependencias.configuracion,
    reloj: dependencias.reloj,
    zonaHoraria: dependencias.zonaHoraria,
  });

  const filasTodas: FilaDesvioOp[] = [];
  const ordenesParaCiclo: { fechaIngreso: string; fechaEntrega: string }[] = [];
  const filasComparativa: Parameters<typeof promedioPorEtapa>[0][number][] = [];

  for (const entrada of ordenes) {
    if (!cumpleFiltroFecha(entrada.orden.fechaEntrega, filtros)) continue;
    const contextoTarjetaOp = {
      ...contexto,
      ...(entrada.clienteNombre !== null ? { clienteNombre: entrada.clienteNombre } : {}),
    };
    const tarjeta = construirTarjetaOrden(
      entrada.orden,
      entrada.etapas,
      contextoTarjetaOp,
      entrada.partesHoras.map((p) => p.horas),
    );
    if (filtros.estado !== undefined && tarjeta.semaforo !== filtros.estado) continue;

    const fila = filaDesvioOp({
      orden: entrada.orden,
      etapas: entrada.etapas,
      partesHoras: entrada.partesHoras.map((p) => p.horas),
      materiales: entrada.materiales,
      contexto: { ...contextoTarjetaOp, valorHoraEstandar: contexto.valorHoraEstandar ?? '0.00' },
    });
    filasTodas.push(fila);
    ordenesParaCiclo.push({
      fechaIngreso: entrada.orden.fechaIngreso,
      fechaEntrega: entrada.orden.fechaEntrega,
    });
    const comparativa = comparativaPorEtapa({
      etapas: entrada.etapas.map((e) => ({ id: e.id, nombre: e.nombre, horasVendidas: e.horasVendidas })),
      partes: entrada.partesHoras.map((p) => ({ etapaId: p.etapaId, horas: p.horas })),
      avance: tarjeta.avance,
    });
    filasComparativa.push(...comparativa);
  }

  const kpis = calcularKpisGlobales({
    filas: filasTodas.map((f) => ({
      horasVendidas: f.horasVendidas,
      horasReales: f.horasReales,
      estado: f.estado,
    })),
    ordenes: ordenesParaCiclo,
  });
  const promedios = promedioPorEtapa(filasComparativa);
  const filas = ordenarFilasDesvio(
    filasTodas,
    filtros.ordenarPor ?? 'numeroOp',
    filtros.orden ?? 'asc',
  );

  return { kpis, promediosPorEtapa: promedios, filas };
}
