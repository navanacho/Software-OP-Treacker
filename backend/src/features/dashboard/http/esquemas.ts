import { z } from 'zod';

const ESTADOS = ['Terminado', 'Atrasado', 'En riesgo', 'En plazo'] as const;
const COLUMNAS_ORDEN = [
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
const DIRECCIONES = ['asc', 'desc'] as const;

function esFechaCalendario(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00.000Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor;
}

const EsquemaFecha = z.string().refine(esFechaCalendario, 'fecha calendaria inválida');

const ConsultaDashboardBase = z
  .object({
    fechaDesde: EsquemaFecha.optional(),
    fechaHasta: EsquemaFecha.optional(),
    estado: z.enum(ESTADOS).optional(),
    ordenarPor: z.enum(COLUMNAS_ORDEN).optional(),
    orden: z.enum(DIRECCIONES).optional(),
  })
  .strict();

export const ConsultaDashboardSchema = ConsultaDashboardBase.refine(
  (consulta) => {
    if (consulta.fechaDesde === undefined || consulta.fechaHasta === undefined) return true;
    return consulta.fechaDesde <= consulta.fechaHasta;
  },
  { message: 'fechaDesde no puede ser posterior a fechaHasta', path: ['fechaHasta'] },
);

export type ConsultaDashboard = z.output<typeof ConsultaDashboardSchema>;

export const ConsultaDashboardJSONSchema = z.toJSONSchema(ConsultaDashboardBase, {
  target: 'draft-07',
});

const FilaDesvioSchema = z.object({
  numeroOp: z.string(),
  codigoPlano: z.string().nullable(),
  cliente: z.string().nullable(),
  estado: z.enum(ESTADOS),
  horasVendidas: z.string(),
  horasReales: z.string(),
  desvioHoras: z.string(),
  desvioPorcentaje: z.string().nullable(),
  margenNeto: z.string(),
});

const KpisSchema = z.object({
  horasVendidasTotales: z.string(),
  horasRealesTotales: z.string(),
  eficienciaGlobal: z.string().nullable(),
  conteoPorEstado: z.object({
    Terminado: z.number().int(),
    Atrasado: z.number().int(),
    'En riesgo': z.number().int(),
    'En plazo': z.number().int(),
  }),
  tiempoPromedioCicloDias: z.number().nullable(),
});

const PromedioEtapaSchema = z.object({
  nombreEtapa: z.string(),
  horasVendidasTotales: z.string(),
  horasRealesTotales: z.string(),
  cantidadOps: z.number().int(),
  horasVendidasPromedio: z.string().nullable(),
  horasRealesPromedio: z.string().nullable(),
});

export const RespuestaDashboardSchema = z.object({
  kpis: KpisSchema,
  promediosPorEtapa: z.array(PromedioEtapaSchema),
  filas: z.array(FilaDesvioSchema),
});

export const RespuestaDashboardJSONSchema = z.toJSONSchema(RespuestaDashboardSchema, {
  target: 'draft-07',
});

export const COLUMNAS_ORDEN_DASHBOARD = COLUMNAS_ORDEN;
export const ESTADOS_SEMAFORO = ESTADOS;
