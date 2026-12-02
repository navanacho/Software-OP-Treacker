import type { EtapaOrden, OrdenTrabajo } from '@velco/domain';

export interface ParteHoraDashboard {
  readonly etapaId: string | null;
  readonly horas: string;
}

export interface MaterialDashboard {
  readonly cantidad: string;
  readonly costoUnitarioCotizado: string;
  readonly costoUnitarioReal: string | null;
}

export interface OrdenDashboard {
  readonly orden: OrdenTrabajo;
  readonly clienteNombre: string | null;
  readonly etapas: readonly EtapaOrden[];
  readonly partesHoras: readonly ParteHoraDashboard[];
  readonly materiales: readonly MaterialDashboard[];
}

export interface DashboardRepository {
  listarParaDashboard(): Promise<readonly OrdenDashboard[]>;
}
