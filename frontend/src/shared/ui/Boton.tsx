import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import estilos from './Boton.module.css';

type VarianteBoton = 'primario' | 'ghost';

export interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variante?: VarianteBoton;
  readonly children: ReactNode;
}

export function Boton({ variante = 'primario', className, type = 'button', children, ...resto }: PropsBoton) {
  return (
    <button type={type} className={clsx(estilos.boton, estilos[variante], className)} {...resto}>
      {children}
    </button>
  );
}
