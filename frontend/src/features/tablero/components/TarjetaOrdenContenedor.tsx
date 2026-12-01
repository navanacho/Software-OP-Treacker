import type { TarjetaOrdenDTO } from '@velco/domain';
import { useDescargarExportacion } from '../../exportacion/hooks/useDescargarExportacion.ts';
import { TarjetaOrden } from './TarjetaOrden.tsx';

interface Props {
  readonly tarjeta: TarjetaOrdenDTO;
  readonly onAlternarEtapa: (ordenId: string, etapaId: string, completada: boolean) => void;
}

export function TarjetaOrdenContenedor({ tarjeta, onAlternarEtapa }: Props) {
  const { descargar, error, descargando } = useDescargarExportacion();

  return (
    <TarjetaOrden
      tarjeta={tarjeta}
      onAlternarEtapa={onAlternarEtapa}
      onDescargar={(variante) => { void descargar(tarjeta.id, variante); }}
      descargando={descargando}
      errorDescarga={error}
    />
  );
}
