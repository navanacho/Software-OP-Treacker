import type { ReactNode } from 'react';
import estilos from './Tabla.module.css';

export interface PropsTabla {
  readonly cabeceras: readonly ReactNode[];
  readonly etiqueta?: string;
  readonly children: ReactNode;
}

export function Tabla({ cabeceras, etiqueta, children }: PropsTabla) {
  return (
    <table className={estilos.tabla}>
      {etiqueta !== undefined ? <caption className={estilos.caption}>{etiqueta}</caption> : null}
      <thead>
        <tr>
          {cabeceras.map((cabecera, indice) => (
            <th key={indice} scope="col" className={estilos.cabecera}>
              {cabecera}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}
