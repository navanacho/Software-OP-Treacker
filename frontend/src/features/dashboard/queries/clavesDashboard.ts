import type { FiltrosDashboard } from '../../../shared/domain-client/consultarDashboard.ts';

export function clavesDashboard(filtros: FiltrosDashboard) {
  return ['dashboard', filtros] as const;
}
