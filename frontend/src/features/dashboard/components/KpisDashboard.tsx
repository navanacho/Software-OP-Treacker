import type { KpisDashboard as Kpis } from '../../../shared/domain-client/consultarDashboard.ts';
import { TarjetaKpi } from '../../../shared/ui/TarjetaKpi.tsx';
import estilos from './KpisDashboard.module.css';

export function KpisDashboard({ kpis }: { readonly kpis: Kpis }) {
  return (
    <section className={estilos.seccion} aria-label="Indicadores generales">
      <div className={estilos.grilla}>
        <TarjetaKpi titulo="Horas vendidas" cifra={kpis.horasVendidasTotales} subtitulo="Totales de la cartera" variante="accent" />
        <TarjetaKpi titulo="Horas reales" cifra={kpis.horasRealesTotales} subtitulo="Registradas" variante="warn" />
        <TarjetaKpi titulo="Eficiencia global" cifra={kpis.eficienciaGlobal} subtitulo="Reales / vendidas" variante="ok" />
        <TarjetaKpi titulo="Tiempo prom. ciclo" cifra={kpis.tiempoPromedioCicloDias} subtitulo="Días (terminadas)" variante="done" />
      </div>
      <div className={estilos.estados} aria-label="Conteo por estado">
        <TarjetaKpi titulo="Terminado" cifra={kpis.conteoPorEstado.Terminado} variante="done" />
        <TarjetaKpi titulo="Atrasado" cifra={kpis.conteoPorEstado.Atrasado} variante="bad" />
        <TarjetaKpi titulo="En riesgo" cifra={kpis.conteoPorEstado['En riesgo']} variante="warn" />
        <TarjetaKpi titulo="En plazo" cifra={kpis.conteoPorEstado['En plazo']} variante="ok" />
      </div>
    </section>
  );
}
