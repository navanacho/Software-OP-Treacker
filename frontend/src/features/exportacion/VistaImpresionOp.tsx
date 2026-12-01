import type { VistaImpresionOp as Vista } from './modeloVistaImpresion.ts';
import estilos from './VistaImpresionOp.module.css';

interface Props {
  readonly vista: Vista;
}

export function VistaImpresionOp({ vista }: Props) {
  return (
    <div className={estilos.contenedor}>
      <div className={estilos.acciones}>
        <button type="button" className={estilos.boton} onClick={() => window.print()}>
          Imprimir / guardar PDF
        </button>
      </div>
      <section data-testid="vista-impresion-op" className={estilos.hoja} aria-label="Vista para impresión">
        <h2>Orden {vista.numeroOp}</h2>
        <dl className={estilos.cabecera}>
          <div>
            <dt>ID Plano</dt>
            <dd>{vista.codigoPlano}</dd>
          </div>
          <div>
            <dt>Cliente</dt>
            <dd>{vista.cliente ?? 'Sin cliente'}</dd>
          </div>
          <div>
            <dt>Descripción de pieza</dt>
            <dd>{vista.descripcionPieza}</dd>
          </div>
          <div>
            <dt>Fecha comprometida</dt>
            <dd>{vista.fechaEntrega}</dd>
          </div>
        </dl>
        <h3>Ruta de etapas</h3>
        {vista.rutaEtapas.length === 0 ? <p>Sin etapas registradas.</p> : (
          <table className={estilos.tabla}>
            <caption>Ruta de etapas con horas reales</caption>
            <thead>
              <tr>
                <th scope="col">Etapa</th>
                <th scope="col">Horas reales</th>
              </tr>
            </thead>
            <tbody>
              {vista.rutaEtapas.map((etapa, indice) => (
                <tr key={`${etapa.nombreEtapa}-${indice}`}>
                  <td>{etapa.nombreEtapa}</td>
                  <td>{etapa.horasReales}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <h3>Materiales de impresión</h3>
        <ul className={estilos.materiales}>
          {vista.materiales.map((material, indice) => (
            <li key={`${material.descripcion}-${indice}`}>
              {material.tipo}: {material.descripcion} — {material.cantidad} {material.unidad ?? '—'}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
