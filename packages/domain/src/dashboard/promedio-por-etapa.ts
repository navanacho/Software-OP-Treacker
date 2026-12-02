import { dividir } from '../decimal/operaciones.ts';
import { calcularHorasVendidasTotales } from '../etapas/horas-vendidas.ts';
import type { FilaComparativaPorEtapa } from '../horas/comparativa.ts';
import { calcularHorasRealesTotales } from '../horas/reglas.ts';

export interface FilaPromedioPorEtapa {
  readonly nombreEtapa: string;
  readonly horasVendidasTotales: string;
  readonly horasRealesTotales: string;
  readonly cantidadOps: number;
  readonly horasVendidasPromedio: string | null;
  readonly horasRealesPromedio: string | null;
}

interface AcumuladoEtapa {
  readonly nombreEtapa: string;
  readonly horasVendidas: string[];
  readonly horasReales: string[];
}

export function promedioPorEtapa(filas: readonly FilaComparativaPorEtapa[]): readonly FilaPromedioPorEtapa[] {
  const grupos = new Map<string, AcumuladoEtapa>();
  for (const fila of filas) {
    const clave = fila.nombreEtapa.trim().toLowerCase();
    const acumulado = grupos.get(clave);
    if (acumulado === undefined) {
      grupos.set(clave, {
        nombreEtapa: fila.nombreEtapa.trim(),
        horasVendidas: [fila.horasVendidas],
        horasReales: [fila.horasReales],
      });
    } else {
      acumulado.horasVendidas.push(fila.horasVendidas);
      acumulado.horasReales.push(fila.horasReales);
    }
  }
  return Array.from(grupos.values()).map((acumulado) => {
    const horasVendidasTotales = calcularHorasVendidasTotales(acumulado.horasVendidas);
    const horasRealesTotales = calcularHorasRealesTotales(acumulado.horasReales);
    const cantidadOps = acumulado.horasVendidas.length;
    return {
      nombreEtapa: acumulado.nombreEtapa,
      horasVendidasTotales,
      horasRealesTotales,
      cantidadOps,
      horasVendidasPromedio: cantidadOps === 0 ? null : dividir(horasVendidasTotales, String(cantidadOps)),
      horasRealesPromedio: cantidadOps === 0 ? null : dividir(horasRealesTotales, String(cantidadOps)),
    };
  });
}
