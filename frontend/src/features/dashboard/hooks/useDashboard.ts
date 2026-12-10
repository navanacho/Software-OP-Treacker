import { useQuery } from '@tanstack/react-query';
import { consultarDashboard, type FiltrosDashboard } from '../../../shared/domain-client/consultarDashboard.ts';
import { clavesDashboard } from '../queries/clavesDashboard.ts';

export function useDashboard(filtros: FiltrosDashboard) {
  return useQuery({
    queryKey: clavesDashboard(filtros),
    queryFn: () => consultarDashboard(filtros),
  });
}
