import type { VarianteExportacion } from './hooks/useDescargarExportacion.ts';
import estilos from './BotonesDescargaOp.module.css';

interface Props {
  readonly onDescargar: (variante: VarianteExportacion) => void;
  readonly descargando?: boolean | undefined;
  readonly error?: string | null | undefined;
}

export function BotonesDescargaOp({ onDescargar, descargando = false, error = null }: Props) {
  return (
    <div className={estilos.acciones}>
      <button
        type="button"
        className={estilos.boton}
        disabled={descargando}
        aria-busy={descargando}
        onClick={() => onDescargar('costeo')}
      >
        Descargar Costeo
      </button>
      <button
        type="button"
        className={estilos.boton}
        disabled={descargando}
        aria-busy={descargando}
        onClick={() => onDescargar('op')}
      >
        Descargar OP
      </button>
      {error !== null && error !== '' ? <p role="alert" className={estilos.error}>{error}</p> : null}
    </div>
  );
}
