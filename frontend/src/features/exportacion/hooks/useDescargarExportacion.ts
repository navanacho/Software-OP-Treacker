import { useState } from 'react';
import { mensajeErrorDescarga } from '../mensajeErrorDescarga.ts';
import { nombreDesdeContentDisposition } from '../nombreDesdeContentDisposition.ts';

export type VarianteExportacion = 'costeo' | 'op';

export interface ResultadoDescargaExportacion {
  descargar: (ordenId: string, variante: VarianteExportacion) => Promise<void>;
  error: string | null;
  descargando: boolean;
}

function guardarArchivo(url: string, nombre: string): void {
  const ancla = document.createElement('a');
  ancla.href = url;
  ancla.download = nombre;
  ancla.click();
}

async function cuerpoParaError(cuerpo: Blob): Promise<unknown> {
  try {
    return JSON.parse(await cuerpo.text()) as unknown;
  } catch {
    return undefined;
  }
}

export function useDescargarExportacion(): ResultadoDescargaExportacion {
  const [error, setError] = useState<string | null>(null);

  const descargar = async (ordenId: string, variante: VarianteExportacion): Promise<void> => {
    setError(null);
    let url: string | null = null;
    try {
      const respuesta = await fetch(`/api/ops/${ordenId}/export?variante=${variante}`);
      const cuerpo = await respuesta.blob();
      url = URL.createObjectURL(cuerpo);
      if (!respuesta.ok) {
        setError(mensajeErrorDescarga(respuesta.status, await cuerpoParaError(cuerpo)));
        return;
      }
      const nombre = nombreDesdeContentDisposition(respuesta.headers.get('content-disposition'));
      if (nombre === null) {
        setError(mensajeErrorDescarga(respuesta.status));
        return;
      }
      guardarArchivo(url, nombre);
    } catch {
      setError(mensajeErrorDescarga(0));
    } finally {
      if (url !== null) URL.revokeObjectURL(url);
    }
  };

  return { descargar, error, descargando: false };
}
