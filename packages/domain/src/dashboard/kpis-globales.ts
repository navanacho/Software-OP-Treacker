import type { EstadoSemaforo } from '../costos/contrato.ts';
import { calcularHorasVendidasTotales } from '../etapas/horas-vendidas.ts';
import { calcularConsumoHoras, calcularHorasRealesTotales } from '../horas/reglas.ts';
import { diasCalendarioEntre } from './dias-calendario.ts';

export type ConteoPorEstado = Record<EstadoSemaforo, number>;

export interface OrdenParaCiclo {
  readonly fechaIngreso: string;
  readonly fechaEntrega: string;
}

export interface FilaParaKpis {
  readonly horasVendidas: string;
  readonly horasReales: string;
  readonly estado: EstadoSemaforo;
}

export interface EntradaKpisGlobales {
  readonly filas: readonly FilaParaKpis[];
  readonly ordenes: readonly OrdenParaCiclo[];
}

export interface KpisGlobales {
  readonly horasVendidasTotales: string;
  readonly horasRealesTotales: string;
  readonly eficienciaGlobal: string | null;
  readonly conteoPorEstado: ConteoPorEstado;
  readonly tiempoPromedioCicloDias: number | null;
}

export function conteoPorEstado(estados: readonly EstadoSemaforo[]): ConteoPorEstado {
  const conteo: Record<EstadoSemaforo, number> = {
    Terminado: 0,
    Atrasado: 0,
    'En riesgo': 0,
    'En plazo': 0,
  };
  for (const estado of estados) conteo[estado] += 1;
  return conteo;
}

export function tiempoPromedioCiclo(ordenes: readonly OrdenParaCiclo[]): number | null {
  if (ordenes.length === 0) return null;
  const totalDias = ordenes.reduce(
    (total, orden) => total + diasCalendarioEntre(orden.fechaIngreso, orden.fechaEntrega),
    0,
  );
  return totalDias / ordenes.length;
}

export function calcularKpisGlobales(entrada: EntradaKpisGlobales): KpisGlobales {
  const horasVendidasTotales = calcularHorasVendidasTotales(entrada.filas.map((fila) => fila.horasVendidas));
  const horasRealesTotales = calcularHorasRealesTotales(entrada.filas.map((fila) => fila.horasReales));
  return {
    horasVendidasTotales,
    horasRealesTotales,
    eficienciaGlobal: calcularConsumoHoras(horasRealesTotales, horasVendidasTotales),
    conteoPorEstado: conteoPorEstado(entrada.filas.map((fila) => fila.estado)),
    tiempoPromedioCicloDias: tiempoPromedioCiclo(entrada.ordenes),
  };
}
