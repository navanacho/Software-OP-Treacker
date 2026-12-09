import clsx from 'clsx';
import estilos from './TarjetaKpi.module.css';

type VarianteTarjetaKpi = 'accent' | 'ok' | 'warn' | 'bad' | 'done';

export interface PropsTarjetaKpi {
  readonly cifra: string | number | null;
  readonly titulo: string;
  readonly subtitulo?: string;
  readonly variante?: VarianteTarjetaKpi;
}

export function TarjetaKpi({ cifra, titulo, subtitulo, variante = 'accent' }: PropsTarjetaKpi) {
  return (
    <article data-testid="tarjeta-kpi" className={clsx(estilos.tarjeta, estilos[variante])}>
      <p data-testid="kpi-cifra" className={estilos.cifra}>
        {cifra === null ? '—' : cifra}
      </p>
      <p className={estilos.titulo}>{titulo}</p>
      {subtitulo !== undefined ? (
        <p data-testid="kpi-subtitulo" className={estilos.subtitulo}>
          {subtitulo}
        </p>
      ) : null}
    </article>
  );
}
