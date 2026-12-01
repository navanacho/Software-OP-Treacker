const NOMBRE_ENTRE_COMILLAS = /filename\s*=\s*"([^"]*)"/i;
const NOMBRE_UTF8 = /filename\*\s*=\s*UTF-8''([^;]*)/i;

function esSeguro(nombre: string): boolean {
  return nombre.trim().length > 0 && !nombre.includes('..') && !nombre.includes('/') && !nombre.includes('\\');
}

export function nombreDesdeContentDisposition(valor: string | null): string | null {
  if (valor === null) return null;

  const simple = NOMBRE_ENTRE_COMILLAS.exec(valor);
  const extendido = simple ? null : NOMBRE_UTF8.exec(valor);
  const crudo = simple?.[1] ?? extendido?.[1];
  if (crudo === undefined) return null;

  let nombre = crudo;
  if (extendido) {
    try {
      nombre = decodeURIComponent(crudo);
    } catch {
      return null;
    }
  }
  return esSeguro(nombre) ? nombre : null;
}
