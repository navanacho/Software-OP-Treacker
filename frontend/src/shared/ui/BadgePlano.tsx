import clsx from 'clsx';
import estilos from './BadgePlano.module.css';

export interface PropsBadgePlano {
  readonly codigoPlano: string | null;
}

export function BadgePlano({ codigoPlano }: PropsBadgePlano) {
  return (
    <span data-testid="badge-plano" className={clsx(estilos.badge, codigoPlano === null && estilos.sinPlano)}>
      {codigoPlano === null ? 'Sin plano' : `Plano: ${codigoPlano}`}
    </span>
  );
}
