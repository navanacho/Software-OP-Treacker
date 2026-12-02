const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MS_POR_DIA = 86_400_000;

function mediaNocheUtc(fecha: string): number | null {
  if (!RE_FECHA.test(fecha)) return null;
  const instante = Date.parse(`${fecha}T00:00:00.000Z`);
  if (Number.isNaN(instante)) return null;
  const canonica = new Date(instante).toISOString().slice(0, 10);
  return canonica === fecha ? instante : null;
}

export function diasCalendarioEntre(desde: string, hasta: string): number {
  const inicio = mediaNocheUtc(desde);
  const fin = mediaNocheUtc(hasta);
  if (inicio === null || fin === null) return 0;
  return Math.round((fin - inicio) / MS_POR_DIA);
}
