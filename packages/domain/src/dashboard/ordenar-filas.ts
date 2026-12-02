import { comparar } from '../decimal/operaciones.ts';
import type { FilaDesvioOp } from './fila-desvio.ts';

export type ClaveOrdenDesvio = keyof FilaDesvioOp;
export type DireccionOrden = 'asc' | 'desc';

const COLUMNAS_NUMERICAS: ReadonlySet<ClaveOrdenDesvio> = new Set<ClaveOrdenDesvio>([
  'horasVendidas',
  'horasReales',
  'desvioHoras',
  'desvioPorcentaje',
  'margenNeto',
]);

function compararCelda(izquierda: string | null, derecha: string | null, clave: ClaveOrdenDesvio): number {
  if (izquierda === null || derecha === null) {
    if (izquierda === null && derecha === null) return 0;
    return izquierda === null ? 1 : -1;
  }
  return COLUMNAS_NUMERICAS.has(clave) ? comparar(izquierda, derecha) : izquierda.localeCompare(derecha);
}

export function ordenarFilasDesvio(
  filas: readonly FilaDesvioOp[],
  clave: ClaveOrdenDesvio = 'numeroOp',
  direccion: DireccionOrden = 'asc',
): readonly FilaDesvioOp[] {
  return [...filas].sort((izquierda, derecha) => {
    const valorIzquierda = izquierda[clave];
    const valorDerecha = derecha[clave];
    const base = compararCelda(valorIzquierda, valorDerecha, clave);
    if (base !== 0) {
      const algunNulo = valorIzquierda === null || valorDerecha === null;
      return algunNulo || direccion === 'asc' ? base : -base;
    }
    return izquierda.numeroOp.localeCompare(derecha.numeroOp);
  });
}
