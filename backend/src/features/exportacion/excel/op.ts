import { sincronizarCalculoOp } from './calculo';
import type { MapaSemanticoPlanilla } from './mapeo';
import {
  areaImpresion,
  compararConDiffControlado,
  verificarInvariantesCalculoOp,
  verificarTextoPlano,
  type InformeGateControlado,
} from './gate';
import {
  descriptorPlantilla,
  FILAS_MANO_OBRA_OP,
  FILAS_MATERIALES_OP,
  FILAS_MAQUINAS_OP,
} from './inventario';
import { parchearPlantilla, type ValoresCelda } from './patcher';
import { mapaCeldas, valorPlano } from './xml';
import { leerZip, type PiezaZip } from './zip';

function contarClaves(mapa: MapaSemanticoPlanilla, prefijo: string, sufijo: string): number {
  return Object.keys(mapa).filter((clave) => clave.startsWith(prefijo) && clave.endsWith(sufijo)).length;
}

const FILA_MAQUINA_INICIAL = 30;
const COLUMNAS_MAQUINA: readonly string[] = ['D', 'E', 'F', 'G'];

export function contarFilasMaquinas(original: Buffer): number {
  const pieza = descriptorPlantilla('op').hojas()[0]?.[1];
  if (pieza === undefined) throw new Error('la plantilla OP no declara la hoja 1640');
  const xml = leerZip(original).find((entrada) => entrada.nombre === pieza)?.datos.toString('utf8');
  if (xml === undefined) throw new Error(`falta la pieza ${pieza} en la plantilla OP`);
  const celdas = mapaCeldas(xml);
  let filas = 0;
  for (let fila = FILA_MAQUINA_INICIAL; fila <= FILA_MAQUINA_INICIAL + FILAS_MAQUINAS_OP; fila += 1) {
    const tieneValor = COLUMNAS_MAQUINA.some((columna) => {
      const celda = celdas.get(`${columna}${fila}`);
      return celda !== undefined && /<(?:v|t)(?:\s[^>]*)?>/.test(celda);
    });
    if (tieneValor) filas += 1;
  }
  return filas;
}

export function validarLimitesOp(mapa: MapaSemanticoPlanilla, filasMaquinas = 0): void {
  const materiales = contarClaves(mapa, 'materiales.', '.descripcion');
  const etapas = contarClaves(mapa, 'rutaEtapas.', '.nombreEtapa');
  if (materiales > FILAS_MATERIALES_OP) {
    throw new Error(`desbordamiento de materiales: ${materiales} > ${FILAS_MATERIALES_OP}`);
  }
  if (etapas > FILAS_MANO_OBRA_OP) {
    throw new Error(`desbordamiento de etapas de mano de obra: ${etapas} > ${FILAS_MANO_OBRA_OP}`);
  }
  if (filasMaquinas > FILAS_MAQUINAS_OP) {
    throw new Error(`desbordamiento de filas de máquinas: ${filasMaquinas} > ${FILAS_MAQUINAS_OP}`);
  }
}

export function valoresOp(mapa: MapaSemanticoPlanilla): ValoresCelda {
  const descriptor = descriptorPlantilla('op');
  const celdaPlano = descriptor.rangoPlano?.celda;
  const valores: Record<string, string> = {};
  for (const celda of descriptor.celdas) {
    if (celda.referencia === celdaPlano) continue;
    const valor = mapa[celda.clave];
    if (valor === undefined) {
      if (celda.clave.startsWith('rutaEtapas.') || celda.clave.startsWith('materiales.')) continue;
      throw new Error(`falta el valor semántico ${celda.clave}`);
    }
    valores[celda.clave] = valor;
  }
  return valores;
}

function verificarValoresSinEnlaces(valores: ValoresCelda, plano: string | null): void {
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor.includes('[1]')) {
      throw new Error(`enlace_externo_no_autorizado clave=${clave}`);
    }
  }
  if (plano?.includes('[1]') === true) {
    throw new Error(`enlace_externo_no_autorizado plano=${plano}`);
  }
}

function contarEnlaces(datos: Buffer): number {
  return (datos.toString('utf8').match(/\[1\]/g) ?? []).length;
}

function verificarSinEnlacesNuevos(original: Buffer, salida: Buffer): void {
  const permitidos = new Map(
    leerZip(original).map((pieza) => [pieza.nombre, contarEnlaces(pieza.datos)]),
  );
  for (const pieza of leerZip(salida)) {
    const permitido = permitidos.get(pieza.nombre) ?? 0;
    const obtenido = contarEnlaces(pieza.datos);
    if (obtenido > permitido) {
      throw new Error(
        `enlace_externo_no_autorizado pieza=${pieza.nombre}: ${obtenido} > ${permitido}`,
      );
    }
  }
}

const AREA_IMPRESION_OP = "'1640'!$A:$S";
const HOJA_UNICA_OP = '1640';

export interface InformeArtefactoImprimibleOp {
  readonly conforme: boolean;
  readonly motivos: readonly string[];
  readonly areaImpresion: string | null;
  readonly hojas: readonly string[];
  readonly piezasIncrustadas: readonly string[];
}

function nombresHojas(piezas: readonly PiezaZip[]): string[] {
  const libro = piezas.find((pieza) => pieza.nombre === 'xl/workbook.xml')?.datos.toString('utf8') ?? '';
  return [...libro.matchAll(/<sheet\s+name="([^"]+)"/g)].map((coincidencia) => coincidencia[1] ?? '');
}

function piezasIncrustadas(piezas: readonly PiezaZip[]): string[] {
  return piezas
    .filter((pieza) => /\.(?:xlsx|xlsm|zip)$/i.test(pieza.nombre) || pieza.nombre.startsWith('xl/embeddings/'))
    .map((pieza) => pieza.nombre);
}

export function verificarArtefactoImprimibleOp(contenido: Buffer): InformeArtefactoImprimibleOp {
  const piezas = leerZip(contenido);
  const hojas = nombresHojas(piezas);
  const incrustadas = piezasIncrustadas(piezas);
  const area = areaImpresion(contenido);
  const motivos: string[] = [];

  if (contenido.subarray(0, 4).toString('latin1') !== 'PK\u0003\u0004') {
    motivos.push('contenedor_no_xlsx');
  }
  if (area !== AREA_IMPRESION_OP) {
    motivos.push(`area_de_impresion: ${area ?? 'ausente'}`);
  }
  if (hojas.length !== 1 || hojas[0] !== HOJA_UNICA_OP) {
    motivos.push(`hojas: ${hojas.join(',') || 'ninguna'}`);
  }
  for (const nombre of incrustadas) {
    motivos.push(`pieza_incrustada: ${nombre}`);
  }

  return {
    conforme: motivos.length === 0,
    motivos,
    areaImpresion: area,
    hojas,
    piezasIncrustadas: incrustadas,
  };
}

export function exigirGateOp(informe: InformeGateControlado): void {
  if (informe.conforme) return;
  const motivos = [
    ...informe.motivos,
    ...informe.piezasNoAutorizadas.map((pieza) => `pieza=${pieza}`),
    ...informe.diferenciasNoAutorizadas.map(
      (diferencia) => `celda=${diferencia.hoja}!${diferencia.celda}`,
    ),
  ];
  throw new Error(`gate de OP no conforme: ${motivos.join('; ') || 'salida no verificada'}`);
}

export function generarOp(
  original: Buffer,
  mapa: MapaSemanticoPlanilla,
  plano: string | null,
  referencia: Buffer = original,
  filasMaquinas: number = Math.max(
    contarFilasMaquinas(original),
    contarClaves(mapa, 'maquinas.', '.descripcion'),
  ),
): Buffer {
  validarLimitesOp(mapa, filasMaquinas);
  const valores = valoresOp(mapa);
  verificarValoresSinEnlaces(valores, plano);
  const parcheada = parchearPlantilla('op', original, valores, plano);
  const salida = sincronizarCalculoOp(original, parcheada);
  const informe = compararConDiffControlado('op', referencia, salida);
  verificarInvariantesCalculoOp(referencia, salida);
  exigirGateOp(informe);
  const artefacto = verificarArtefactoImprimibleOp(salida);
  if (!artefacto.conforme) {
    throw new Error(`artefacto imprimible no conforme: ${artefacto.motivos.join('; ')}`);
  }
  verificarSinEnlacesNuevos(referencia, salida);
  const texto = verificarTextoPlano(referencia, salida, valorPlano(plano));
  if (!texto.conforme) {
    throw new Error(
      `texto del plano no conforme: esperado ${texto.esperado}, obtenido ${texto.obtenido}; alternativa intacta: ${texto.alternativaIntacta}`,
    );
  }
  return salida;
}
