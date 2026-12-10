import { useMemo, useState } from 'react';
import type { FiltrosDashboard as Filtros } from '../../../shared/domain-client/consultarDashboard.ts';
import { ESTADOS } from '../../../shared/domain-client/esquemas.ts';
import { Boton } from '../../../shared/ui/Boton.tsx';
import estilos from './FiltrosDashboard.module.css';

interface PropsFiltrosDashboard {
  readonly filtros: Filtros;
  readonly onCambiar: (filtros: Filtros) => void;
  readonly onLimpiar: () => void;
}

const ESTADOS_ACTIVAS = ['Atrasado', 'En riesgo', 'En plazo'] as const;
const ESTADOS_TERMINADAS = ['Terminado'] as const;

function rangoInvalido(fechaDesde?: string, fechaHasta?: string): boolean {
  return Boolean(fechaDesde && fechaHasta && fechaDesde > fechaHasta);
}

export function FiltrosDashboard({ filtros, onCambiar, onLimpiar }: PropsFiltrosDashboard) {
  const [avisoRango, setAvisoRango] = useState<string | null>(null);
  const hayFiltros = useMemo(() => Boolean(filtros.fechaDesde || filtros.fechaHasta || filtros.estado), [filtros]);

  function emitir(siguientes: Filtros): void {
    if (rangoInvalido(siguientes.fechaDesde, siguientes.fechaHasta)) {
      setAvisoRango('La fecha "Desde" no puede ser posterior a "Hasta".');
      return;
    }
    setAvisoRango(null);
    onCambiar(siguientes);
  }

  function onEstado(valor: string): void {
    const base: Filtros = { ...filtros };
    if (valor === '') {
      const { estado: _estado, ...resto } = base;
      emitir(resto);
      return;
    }
    emitir({ ...base, estado: valor });
  }

  function onFecha(clave: 'fechaDesde' | 'fechaHasta', valor: string): void {
    const base: Filtros = { ...filtros };
    if (valor === '') {
      if (clave === 'fechaDesde') {
        const { fechaDesde: _omit, ...resto } = base;
        emitir(resto);
      } else {
        const { fechaHasta: _omit, ...resto } = base;
        emitir(resto);
      }
      return;
    }
    emitir({ ...base, [clave]: valor });
  }

  return (
    <section className={estilos.panel} aria-label="Filtros del dashboard">
      <fieldset className={estilos.fieldset}>
        <legend className={estilos.legend}>Fecha comprometida</legend>
        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Desde</span>
          <input
            className={estilos.input}
            type="date"
            value={filtros.fechaDesde ?? ''}
            onChange={(e) => onFecha('fechaDesde', e.target.value)}
          />
        </label>
        <label className={estilos.campo}>
          <span className={estilos.etiqueta}>Hasta</span>
          <input
            className={estilos.input}
            type="date"
            value={filtros.fechaHasta ?? ''}
            onChange={(e) => onFecha('fechaHasta', e.target.value)}
          />
        </label>
      </fieldset>

      <label className={estilos.campo}>
        <span className={estilos.etiqueta}>Estado</span>
        <select
          className={estilos.input}
          value={filtros.estado ?? ''}
          onChange={(e) => onEstado(e.target.value)}
        >
          <option value="">Todas</option>
          <optgroup label="Activas">
            {ESTADOS_ACTIVAS.filter((e) => ESTADOS.includes(e)).map((estado) => (
              <option key={estado} value={estado}>{estado}</option>
            ))}
          </optgroup>
          <optgroup label="Terminadas">
            {ESTADOS_TERMINADAS.filter((e) => ESTADOS.includes(e)).map((estado) => (
              <option key={estado} value={estado}>{estado}</option>
            ))}
          </optgroup>
        </select>
      </label>

      <div className={estilos.acciones}>
        <Boton variante="ghost" onClick={onLimpiar} disabled={!hayFiltros}>Limpiar filtros</Boton>
      </div>

      {avisoRango ? <p className={estilos.aviso} role="alert">{avisoRango}</p> : null}
    </section>
  );
}
