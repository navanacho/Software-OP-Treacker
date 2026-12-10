import { useMemo, useState } from 'react';
import { useDashboard } from './hooks/useDashboard.ts';
import type { ColumnaOrdenDashboard, FiltrosDashboard } from '../../shared/domain-client/consultarDashboard.ts';
import { EstadoMensaje } from '../../shared/ui/EstadoMensaje.tsx';
import { Boton } from '../../shared/ui/Boton.tsx';
import { KpisDashboard } from './components/KpisDashboard.tsx';
import { BarrasPorEtapa } from './components/BarrasPorEtapa.tsx';
import { TablaDesvios } from './components/TablaDesvios.tsx';
import { FiltrosDashboard as FiltrosDashboardPanel } from './components/FiltrosDashboard.tsx';
import estilos from './DashboardPage.module.css';

interface PropsDashboardPage {
  readonly filtrosIniciales?: FiltrosDashboard;
}

const FILTROS_VACIOS: FiltrosDashboard = {};

function hayFiltrosActivos(filtros: FiltrosDashboard): boolean {
  return (['fechaDesde', 'fechaHasta', 'estado'] as const).some((clave) => {
    const valor = filtros[clave];
    return typeof valor === 'string' && valor.trim() !== '';
  });
}

export function DashboardPage({ filtrosIniciales = FILTROS_VACIOS }: PropsDashboardPage) {
  const [filtros, setFiltros] = useState<FiltrosDashboard>(filtrosIniciales);
  const { data, isLoading, isError, refetch } = useDashboard(filtros);
  const filtrosActivos = useMemo(() => hayFiltrosActivos(filtros), [filtros]);

  function manejarOrdenar(columna: ColumnaOrdenDashboard): void {
    setFiltros((actual) => {
      const ordenActual = actual.orden ?? 'asc';
      const columnaActual = actual.ordenarPor ?? 'numeroOp';
      if (columnaActual === columna) {
        return { ...actual, ordenarPor: columna, orden: ordenActual === 'asc' ? 'desc' : 'asc' };
      }
      return { ...actual, ordenarPor: columna, orden: 'asc' };
    });
  }

  return (
    <main className={estilos.pagina} data-testid="dashboard-page">
      <header className={estilos.encabezado}>
        <div>
          <p className={estilos.kicker}>Velco</p>
          <h1 className={estilos.titulo}>Dashboard General</h1>
        </div>
      </header>

      <FiltrosDashboardPanel
        filtros={filtros}
        onCambiar={(siguientes) => setFiltros(siguientes)}
        onLimpiar={() => setFiltros(FILTROS_VACIOS)}
      />

      {isLoading ? <p className={estilos.cargando}>Cargando dashboard...</p> : null}

      {isError ? (
        <EstadoMensaje
          tipo="error"
          titulo="No se pudo cargar el dashboard"
          mensaje="Ocurrió un error al consultar los datos."
          accion={<Boton variante="ghost" onClick={() => { void refetch(); }}>Reintentar</Boton>}
        />
      ) : null}

      {data && data.filas.length === 0 ? (
        <EstadoMensaje
          tipo="vacio"
          titulo="Sin resultados"
          mensaje={filtrosActivos ? 'No hay resultados para los filtros seleccionados.' : 'No hay órdenes para mostrar.'}
          accion={filtrosActivos ? <Boton variante="ghost" onClick={() => setFiltros(FILTROS_VACIOS)}>Limpiar filtros</Boton> : undefined}
        />
      ) : null}

      {data && data.filas.length > 0 ? (
        <div className={estilos.contenido}>
          <KpisDashboard kpis={data.kpis} />
          <BarrasPorEtapa promedios={data.promediosPorEtapa} />
          <TablaDesvios
            filas={data.filas}
            ordenarPor={filtros.ordenarPor ?? 'numeroOp'}
            orden={filtros.orden ?? 'asc'}
            onOrdenar={manejarOrdenar}
          />
        </div>
      ) : null}
    </main>
  );
}
