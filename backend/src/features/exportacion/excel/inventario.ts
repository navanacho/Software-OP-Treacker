export type IdPlantilla = 'costeo' | 'costeo-c14' | 'op';

export type TipoCelda = 'numerico' | 'cadena' | 'inlineStr';

export interface CeldaDescriptor {
  hoja: string;
  pieza: string;
  referencia: string;
  clave: string;
  tipo: TipoCelda;
}

export interface DescriptorRangoPlano {
  celda: string;
  fusion: string;
  tipo: 'inlineStr';
  alternativa: { rango: string; texto: string };
}

export interface DescriptorPlantilla {
  id: IdPlantilla;
  archivo: string;
  celdas: readonly CeldaDescriptor[];
  hojas: () => ReadonlyArray<readonly [string, string]>;
  piezasAutorizadas: () => readonly string[];
  piezasDerivadas?: () => readonly string[];
  rangoPlano?: DescriptorRangoPlano;
}

const hojasCosteo: ReadonlyArray<readonly [string, string]> = [
  ['1', 'xl/worksheets/sheet2.xml'],
  ['2', 'xl/worksheets/sheet3.xml'],
  ['3', 'xl/worksheets/sheet4.xml'],
  ['4', 'xl/worksheets/sheet5.xml'],
  ['5', 'xl/worksheets/sheet6.xml'],
];

export const FILAS_MATERIALES_COSTEO = 19;

const piezaHojaUnoCosteo = 'xl/worksheets/sheet2.xml';

const hojasCosteoC14: ReadonlyArray<readonly [string, string]> = [['1', piezaHojaUnoCosteo]];

const celdasCosteoC14: readonly CeldaDescriptor[] = [
  { hoja: '1', pieza: piezaHojaUnoCosteo, referencia: 'C6', clave: 'cliente', tipo: 'inlineStr' },
  { hoja: '1', pieza: piezaHojaUnoCosteo, referencia: 'C7', clave: 'numeroOp', tipo: 'inlineStr' },
  { hoja: '1', pieza: piezaHojaUnoCosteo, referencia: 'P13', clave: 'horasReales', tipo: 'numerico' },
  { hoja: '1', pieza: piezaHojaUnoCosteo, referencia: 'R10', clave: 'horasReales', tipo: 'numerico' },
  ...Array.from({ length: 9 }, (_, indice): CeldaDescriptor => ({
    hoja: '1',
    pieza: piezaHojaUnoCosteo,
    referencia: `Q${13 + indice}`,
    clave: 'valorHora',
    tipo: 'numerico',
  })),
  ...Array.from({ length: FILAS_MATERIALES_COSTEO }, (_, indice): readonly CeldaDescriptor[] => {
    const fila = 40 + indice;
    return [
      {
        hoja: '1',
        pieza: piezaHojaUnoCosteo,
        referencia: `C${fila}`,
        clave: `materiales.${indice}.descripcion`,
        tipo: 'inlineStr',
      },
      {
        hoja: '1',
        pieza: piezaHojaUnoCosteo,
        referencia: `O${fila}`,
        clave: `materiales.${indice}.cantidad`,
        tipo: 'numerico',
      },
      {
        hoja: '1',
        pieza: piezaHojaUnoCosteo,
        referencia: `P${fila}`,
        clave: `materiales.${indice}.un`,
        tipo: 'inlineStr',
      },
      {
        hoja: '1',
        pieza: piezaHojaUnoCosteo,
        referencia: `Q${fila}`,
        clave: `materiales.${indice}.costoUnitario`,
        tipo: 'numerico',
      },
      {
        hoja: '1',
        pieza: piezaHojaUnoCosteo,
        referencia: `R${fila}`,
        clave: `materiales.${indice}.costoTotal`,
        tipo: 'numerico',
      },
    ];
  }).flat(),
  { hoja: '1', pieza: piezaHojaUnoCosteo, referencia: 'R59', clave: 'costos.costoMaterialesReal', tipo: 'numerico' },
];

export const FILAS_MATERIALES_OP = 16;
export const FILAS_MANO_OBRA_OP = 10;
export const FILAS_MAQUINAS_OP = 17;

export const PIEZA_HOJA_OP = 'xl/worksheets/sheet1.xml';
export const PIEZA_CALCCHAIN_OP = 'xl/calcChain.xml';

const piezaHojaOP = PIEZA_HOJA_OP;
const hojasOP: ReadonlyArray<readonly [string, string]> = [['1640', piezaHojaOP]];

const rangoPlanoOP: DescriptorRangoPlano = {
  celda: 'O7',
  fusion: 'O7:R8',
  tipo: 'inlineStr',
  alternativa: { rango: 'J7:N8', texto: 'PC N°: ' },
};

const celdasOP: readonly CeldaDescriptor[] = [
  { hoja: '1640', pieza: piezaHojaOP, referencia: 'D7', clave: 'numeroOp', tipo: 'cadena' },
  { hoja: '1640', pieza: piezaHojaOP, referencia: 'D10', clave: 'cliente', tipo: 'cadena' },
  { hoja: '1640', pieza: piezaHojaOP, referencia: 'D11', clave: 'descripcionPieza', tipo: 'cadena' },
  { hoja: '1640', pieza: piezaHojaOP, referencia: 'O10', clave: 'fechaEntrega', tipo: 'cadena' },
  {
    hoja: '1640',
    pieza: piezaHojaOP,
    referencia: rangoPlanoOP.celda,
    clave: `1640:${rangoPlanoOP.celda}`,
    tipo: rangoPlanoOP.tipo,
  },
  ...Array.from({ length: FILAS_MANO_OBRA_OP }, (_, indice): CeldaDescriptor => ({
    hoja: '1640',
    pieza: piezaHojaOP,
    referencia: `D${17 + indice}`,
    clave: `rutaEtapas.${indice}.nombreEtapa`,
    tipo: 'inlineStr',
  })),
  ...Array.from({ length: FILAS_MANO_OBRA_OP }, (_, indice): CeldaDescriptor => ({
    hoja: '1640',
    pieza: piezaHojaOP,
    referencia: `Q${17 + indice}`,
    clave: `rutaEtapas.${indice}.horasReales`,
    tipo: 'numerico',
  })),
  ...Array.from({ length: FILAS_MATERIALES_OP }, (_, indice): readonly CeldaDescriptor[] => [
    {
      hoja: '1640',
      pieza: piezaHojaOP,
      referencia: `C${49 + indice}`,
      clave: `materiales.${indice}.cantidad`,
      tipo: 'numerico',
    },
    {
      hoja: '1640',
      pieza: piezaHojaOP,
      referencia: `D${49 + indice}`,
      clave: `materiales.${indice}.descripcion`,
      tipo: 'inlineStr',
    },
  ]).flat(),
];

const descriptors: Readonly<Record<IdPlantilla, DescriptorPlantilla>> = {
  costeo: {
    id: 'costeo',
    archivo: 'MASTER COSTEO NUEVO.xlsx',
    celdas: hojasCosteo.flatMap(([hoja, pieza]) => [
      { hoja, pieza, referencia: 'C6', clave: `${hoja}:C6`, tipo: 'numerico' as const },
      { hoja, pieza, referencia: 'C7', clave: `${hoja}:C7`, tipo: 'numerico' as const },
    ]),
    hojas: () => hojasCosteo,
    piezasAutorizadas: () => hojasCosteo.map(([, pieza]) => pieza),
  },
  'costeo-c14': {
    id: 'costeo-c14',
    archivo: 'MASTER COSTEO NUEVO.xlsx',
    celdas: celdasCosteoC14,
    hojas: () => hojasCosteoC14,
    piezasAutorizadas: () => hojasCosteoC14.map(([, pieza]) => pieza),
  },
  op: {
    id: 'op',
    archivo: 'A - OP-MASTER.xlsx',
    celdas: celdasOP,
    hojas: () => hojasOP,
    piezasAutorizadas: () => hojasOP.map(([, pieza]) => pieza),
    piezasDerivadas: () => [PIEZA_CALCCHAIN_OP],
    rangoPlano: rangoPlanoOP,
  },
};

export function descriptorPlantilla(id: IdPlantilla): DescriptorPlantilla {
  return descriptors[id];
}
