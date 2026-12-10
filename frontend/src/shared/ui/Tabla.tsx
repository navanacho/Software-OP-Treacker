import type { ReactNode } from 'react';
import estilos from './Tabla.module.css';

export interface CabeceraTabla {
  readonly contenido: ReactNode;
  readonly clave?: string;
  readonly ariaSort?: 'ascending' | 'descending' | 'none';
  readonly onOrdenar?: () => void;
}

export type CabeceraTablaEntrada = ReactNode | CabeceraTabla;

export interface PropsTabla {
  readonly cabeceras: readonly CabeceraTablaEntrada[];
  readonly etiqueta?: string;
  readonly children: ReactNode;
}

function esCabeceraEstructurada(cabecera: CabeceraTablaEntrada): cabecera is CabeceraTabla {
  return typeof cabecera === 'object' && cabecera !== null && 'contenido' in cabecera;
}

export function Tabla({ cabeceras, etiqueta, children }: PropsTabla) {
  return (
    <table className={estilos.tabla}>
      {etiqueta !== undefined ? <caption className={estilos.caption}>{etiqueta}</caption> : null}
      <thead>
        <tr>
          {cabeceras.map((cabecera, indice) => {
            const estructurada = esCabeceraEstructurada(cabecera);
            const contenido = estructurada ? cabecera.contenido : cabecera;
            const ariaSort = estructurada ? cabecera.ariaSort : undefined;
            const onOrdenar = estructurada ? cabecera.onOrdenar : undefined;
            const clave = estructurada && cabecera.clave !== undefined ? cabecera.clave : String(indice);

            return (
              <th key={clave} scope="col" className={estilos.cabecera} aria-sort={ariaSort}>
                {onOrdenar ? (
                  <button type="button" className={estilos.botonOrden} onClick={onOrdenar}>
                    {contenido}
                  </button>
                ) : contenido}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
