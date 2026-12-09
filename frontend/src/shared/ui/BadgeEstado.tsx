import clsx from 'clsx';
import type { ReactNode } from 'react';
import estilos from './BadgeEstado.module.css';

type VarianteBadgeEstado = 'ok' | 'warn' | 'bad' | 'done';

export interface PropsBadgeEstado {
  readonly estado: VarianteBadgeEstado;
  readonly children: ReactNode;
}

export function BadgeEstado({ estado, children }: PropsBadgeEstado) {
  return (
    <span data-testid="badge-estado" className={clsx(estilos.badge, estilos[estado])}>
      {children}
    </span>
  );
}
