import clsx from 'clsx';
import type { ReactNode } from 'react';
import estilos from './EstadoMensaje.module.css';

type TipoEstadoMensaje = 'vacio' | 'error';

export interface PropsEstadoMensaje {
  readonly tipo: TipoEstadoMensaje;
  readonly mensaje: string;
  readonly titulo?: string;
  readonly accion?: ReactNode;
}

export function EstadoMensaje({ tipo, mensaje, titulo, accion }: PropsEstadoMensaje) {
  return (
    <section
      data-testid="estado-mensaje"
      className={clsx(estilos.contenedor, estilos[tipo])}
      role={tipo === 'error' ? 'alert' : 'status'}
    >
      <span aria-hidden="true" className={estilos.franja} />
      {titulo !== undefined ? <h2 className={estilos.titulo}>{titulo}</h2> : null}
      <p className={estilos.mensaje}>{mensaje}</p>
      {accion !== undefined ? <div className={estilos.accion}>{accion}</div> : null}
    </section>
  );
}
