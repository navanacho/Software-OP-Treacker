import type { PromedioEtapaDashboard } from '../../../shared/domain-client/consultarDashboard.ts';
import { BarraComparativa } from '../../../shared/ui/BarraComparativa.tsx';
import estilos from './BarrasPorEtapa.module.css';

function aNumero(valor: string): number {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

function textoPromedio(etiqueta: string, valor: string | null): string {
  return `${etiqueta}: ${valor === null ? '—' : `${valor} h`}`;
}

export function BarrasPorEtapa({ promedios }: { readonly promedios: readonly PromedioEtapaDashboard[] }) {
  return (
    <section className={estilos.seccion} aria-label="Promedios por etapa">
      <h2 className={estilos.titulo}>Promedios por etapa</h2>
      <div className={estilos.lista}>
        {promedios.map((etapa) => (
          <article key={etapa.nombreEtapa} className={estilos.fila}>
            <div className={estilos.encabezado}>
              <h3 className={estilos.nombre}>{etapa.nombreEtapa}</h3>
              <span className={estilos.cantidad}>{etapa.cantidadOps} OPs</span>
            </div>
            <BarraComparativa vendidas={aNumero(etapa.horasVendidasTotales)} reales={aNumero(etapa.horasRealesTotales)} />
            <p className={estilos.promedios}>
              <span>{textoPromedio('Prom. vendidas', etapa.horasVendidasPromedio)}</span>
              <span>{textoPromedio('Prom. reales', etapa.horasRealesPromedio)}</span>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
