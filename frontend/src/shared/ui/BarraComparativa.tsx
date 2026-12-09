import clsx from 'clsx';
import estilos from './BarraComparativa.module.css';

export interface PropsBarraComparativa {
  readonly vendidas: number;
  readonly reales: number;
}

function porcentaje(valor: number, maximo: number): string {
  if (maximo <= 0) return '0%';
  const proporcion = Math.min(100, Math.max(0, (valor / maximo) * 100));
  return `${proporcion}%`;
}

export function BarraComparativa({ vendidas, reales }: PropsBarraComparativa) {
  const maximo = Math.max(vendidas, reales);
  const excede = reales > vendidas;
  return (
    <div
      data-testid="barra-comparativa"
      className={estilos.contenedor}
      role="img"
      aria-label={`Horas vendidas: ${vendidas}h, horas reales: ${reales}h`}
    >
      <div className={estilos.fila}>
        <span className={estilos.etiqueta}>Vendidas</span>
        <div className={estilos.pista}>
          <div
            data-testid="barra-vendidas"
            className={clsx(estilos.relleno, estilos.vendidas)}
            style={{ width: porcentaje(vendidas, maximo) }}
          />
        </div>
      </div>
      <div className={estilos.fila}>
        <span className={estilos.etiqueta}>Reales</span>
        <div className={estilos.pista}>
          <div
            data-testid="barra-reales"
            className={clsx(estilos.relleno, excede ? estilos.excedido : estilos.reales)}
            style={{ width: porcentaje(reales, maximo) }}
          />
        </div>
      </div>
    </div>
  );
}
