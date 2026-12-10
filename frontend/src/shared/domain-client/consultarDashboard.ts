import { z } from 'zod';
import { ESTADOS } from './esquemas.ts';

export const ORDENES_DASHBOARD = ['asc', 'desc'] as const;
export const COLUMNAS_ORDEN_DASHBOARD = [
  'numeroOp',
  'codigoPlano',
  'cliente',
  'estado',
  'horasVendidas',
  'horasReales',
  'desvioHoras',
  'desvioPorcentaje',
  'margenNeto',
] as const;

export type ColumnaOrdenDashboard = (typeof COLUMNAS_ORDEN_DASHBOARD)[number];
export type DireccionOrdenDashboard = (typeof ORDENES_DASHBOARD)[number];

export interface FiltrosDashboard {
  readonly fechaDesde?: string;
  readonly fechaHasta?: string;
  readonly estado?: string;
  readonly ordenarPor?: ColumnaOrdenDashboard;
  readonly orden?: DireccionOrdenDashboard;
}

const EsquemaConteoPorEstado = z.object({
  Terminado: z.number().int(),
  Atrasado: z.number().int(),
  'En riesgo': z.number().int(),
  'En plazo': z.number().int(),
}).strict();

const EsquemaKpisDashboard = z.object({
  horasVendidasTotales: z.string(),
  horasRealesTotales: z.string(),
  eficienciaGlobal: z.string().nullable(),
  conteoPorEstado: EsquemaConteoPorEstado,
  tiempoPromedioCicloDias: z.number().nullable(),
}).strict();

const EsquemaPromedioEtapaDashboard = z.object({
  nombreEtapa: z.string(),
  horasVendidasTotales: z.string(),
  horasRealesTotales: z.string(),
  cantidadOps: z.number().int(),
  horasVendidasPromedio: z.string().nullable(),
  horasRealesPromedio: z.string().nullable(),
}).strict();

const EsquemaFilaDesvioDashboard = z.object({
  numeroOp: z.string(),
  codigoPlano: z.string().nullable(),
  cliente: z.string().nullable(),
  estado: z.enum(ESTADOS),
  horasVendidas: z.string(),
  horasReales: z.string(),
  desvioHoras: z.string(),
  desvioPorcentaje: z.string().nullable(),
  margenNeto: z.string(),
}).strict();

export const EsquemaRespuestaDashboard = z.object({
  kpis: EsquemaKpisDashboard,
  promediosPorEtapa: z.array(EsquemaPromedioEtapaDashboard),
  filas: z.array(EsquemaFilaDesvioDashboard),
}).strict();

export type KpisDashboard = z.infer<typeof EsquemaKpisDashboard>;
export type PromedioEtapaDashboard = z.infer<typeof EsquemaPromedioEtapaDashboard>;
export type FilaDesvioDashboard = z.infer<typeof EsquemaFilaDesvioDashboard>;
export type RespuestaDashboard = z.infer<typeof EsquemaRespuestaDashboard>;

type ConsultaHttp = (url: string, init?: RequestInit) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export async function consultarDashboard(
  filtros: FiltrosDashboard,
  consulta: ConsultaHttp = fetch,
): Promise<RespuestaDashboard> {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (typeof valor === 'string' && valor.trim() !== '') params.set(clave, valor);
  }
  const qs = params.toString();
  const url = `/api/dashboard${qs ? `?${qs}` : ''}`;
  const respuesta = await consulta(url);
  if (!respuesta.ok) {
    throw new Error('No se pudo consultar el dashboard');
  }
  return EsquemaRespuestaDashboard.parse(await respuesta.json());
}
