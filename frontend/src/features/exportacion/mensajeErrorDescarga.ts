const MENSAJE_SERVICIO =
  'No se pudo generar el archivo por un problema del servicio. Intentá de nuevo en unos minutos; si persiste, contactá a administración.';

const MENSAJES_POR_ESTADO: ReadonlyMap<number, string> = new Map([
  [404, 'No se encontró la orden. Verificá el N° de OP e intentá de nuevo.'],
  [422, 'La solicitud de exportación no es válida. Volvé al detalle de la OP e intentá de nuevo.'],
  [500, MENSAJE_SERVICIO],
]);

const MENSAJE_PLANTILLA_AUSENTE =
  'No se pudo generar el archivo: falta la plantilla oficial. Contactá a administración y volvé a intentar más tarde.';

function esPlantillaAusente(cuerpo: unknown): boolean {
  return (
    typeof cuerpo === 'object' &&
    cuerpo !== null &&
    'error' in cuerpo &&
    cuerpo.error === 'plantilla_no_encontrada'
  );
}

export function mensajeErrorDescarga(status: number, cuerpo?: unknown): string {
  if (status === 500 && esPlantillaAusente(cuerpo)) return MENSAJE_PLANTILLA_AUSENTE;
  return MENSAJES_POR_ESTADO.get(status) ?? MENSAJE_SERVICIO;
}
