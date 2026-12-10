export function formatearValorNulo(valor: string | null): string {
  return valor ?? '—';
}

export function esNegativo(valor: string): boolean {
  return valor.trim().startsWith('-');
}
