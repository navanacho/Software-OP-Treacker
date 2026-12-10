import clsx from 'clsx';
import type {
  ColumnaOrdenDashboard,
  DireccionOrdenDashboard,
  FilaDesvioDashboard,
} from '../../../shared/domain-client/consultarDashboard.ts';
import { Tabla } from '../../../shared/ui/Tabla.tsx';
import type { CabeceraTablaEntrada } from '../../../shared/ui/Tabla.tsx';
import { BadgePlano } from '../../../shared/ui/BadgePlano.tsx';
import { BadgeEstado } from '../../../shared/ui/BadgeEstado.tsx';
import { esNegativo, formatearValorNulo } from '../formato.ts';
import estilos from './TablaDesvios.module.css';

interface DefinicionColumna {
  readonly etiqueta: string;
  readonly clave: ColumnaOrdenDashboard;
}

const COLUMNAS: readonly DefinicionColumna[] = [
  { etiqueta: 'N° OP', clave: 'numeroOp' },
  { etiqueta: 'ID Plano', clave: 'codigoPlano' },
  { etiqueta: 'Cliente', clave: 'cliente' },
  { etiqueta: 'Estado', clave: 'estado' },
  { etiqueta: 'Horas Vendidas', clave: 'horasVendidas' },
  { etiqueta: 'Horas Reales', clave: 'horasReales' },
  { etiqueta: 'Desvío (hs)', clave: 'desvioHoras' },
  { etiqueta: 'Desvío (%)', clave: 'desvioPorcentaje' },
  { etiqueta: 'Margen Neto', clave: 'margenNeto' },
];

export interface PropsTablaDesvios {
  readonly filas: readonly FilaDesvioDashboard[];
  readonly ordenarPor?: ColumnaOrdenDashboard;
  readonly orden?: DireccionOrdenDashboard;
  readonly onOrdenar?: (columna: ColumnaOrdenDashboard) => void;
}

function varianteEstado(estado: FilaDesvioDashboard['estado']): 'ok' | 'warn' | 'bad' | 'done' {
  switch (estado) {
    case 'En plazo':
      return 'ok';
    case 'En riesgo':
      return 'warn';
    case 'Atrasado':
      return 'bad';
    case 'Terminado':
      return 'done';
  }
}

function claseNumero(valor: string): string {
  return clsx(estilos.numero, esNegativo(valor) ? estilos.negativo : estilos.positivo);
}

export function TablaDesvios({ filas, ordenarPor, orden, onOrdenar }: PropsTablaDesvios) {
  const cabeceras: CabeceraTablaEntrada[] = COLUMNAS.map((columna) => {
    const ariaSort = ordenarPor === columna.clave
      ? (orden === 'desc' ? 'descending' : 'ascending')
      : 'none';
    return {
      contenido: columna.etiqueta,
      clave: columna.clave,
      ariaSort,
      ...(onOrdenar ? { onOrdenar: () => onOrdenar(columna.clave) } : {}),
    };
  });

  return (
    <section className={estilos.seccion} aria-label="Desvíos por orden">
      <h2 className={estilos.titulo}>Desvíos por orden</h2>
      <Tabla cabeceras={cabeceras} etiqueta="Desvíos por orden. Desvío %: positivo = ahorro.">
        {filas.map((fila) => (
          <tr key={fila.numeroOp}>
            <td className={estilos.numero}>{fila.numeroOp}</td>
            <td><BadgePlano codigoPlano={fila.codigoPlano} /></td>
            <td>{fila.cliente ?? '—'}</td>
            <td><BadgeEstado estado={varianteEstado(fila.estado)}>{fila.estado}</BadgeEstado></td>
            <td className={estilos.numero}>{fila.horasVendidas}</td>
            <td className={estilos.numero}>{fila.horasReales}</td>
            <td className={claseNumero(fila.desvioHoras)}>{fila.desvioHoras}</td>
            <td className={fila.desvioPorcentaje === null ? estilos.numero : claseNumero(fila.desvioPorcentaje)}>
              {formatearValorNulo(fila.desvioPorcentaje)}
            </td>
            <td className={claseNumero(fila.margenNeto)}>{fila.margenNeto}</td>
          </tr>
        ))}
      </Tabla>
    </section>
  );
}
