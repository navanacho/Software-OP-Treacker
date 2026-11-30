import { PIEZA_CALCCHAIN_OP, PIEZA_HOJA_OP } from './inventario';
import { celdaUnica, mapaCeldas, referenciasDeRango } from './xml';
import { escribirZip, leerZip, type PiezaZip } from './zip';

export interface GrupoShared {
  readonly si: string;
  readonly maestro: { readonly referencia: string; readonly rango: string } | undefined;
  readonly miembros: readonly string[];
}

export function tieneFormula(celda: string): boolean {
  return /<f(?:\s[^>]*)?(?:\/>|>)/.test(celda);
}

function atributosFormula(celda: string): string {
  return celda.match(/<f([^>]*)>/)?.[1] ?? '';
}

export function gruposShared(xml: string): readonly GrupoShared[] {
  const porSi = new Map<
    string,
    {
      maestro: { referencia: string; rango: string } | undefined;
      miembros: string[];
    }
  >();

  for (const [referencia, celda] of mapaCeldas(xml)) {
    const atributos = atributosFormula(celda);
    if (!/\bt="shared"/.test(atributos)) continue;
    const si = atributos.match(/\bsi="([^"]+)"/)?.[1];
    if (si === undefined) continue;
    const grupo = porSi.get(si) ?? { maestro: undefined, miembros: [] };
    const rango = atributos.match(/\bref="([^"]+)"/)?.[1];
    if (rango !== undefined) {
      grupo.maestro = { referencia, rango };
    } else {
      grupo.miembros.push(referencia);
    }
    porSi.set(si, grupo);
  }

  return [...porSi].map(([si, grupo]) => ({
    si,
    maestro: grupo.maestro,
    miembros: grupo.miembros,
  }));
}

export function referenciasFormulasPerdidas(
  hojaOriginal: string,
  hojaGenerada: string,
): string[] {
  const originales = mapaCeldas(hojaOriginal);
  const generadas = mapaCeldas(hojaGenerada);
  return [...originales]
    .filter(([referencia, celda]) => tieneFormula(celda) && !tieneFormula(generadas.get(referencia) ?? ''))
    .map(([referencia]) => referencia);
}

function quitarFormulaDeCelda(celda: string): string {
  return celda.replace(/<f(?:\s[^>]*)?(?:\/>|>[\s\S]*?<\/f>)/, '');
}

export function convertirSharedSinMaestro(
  hojaOriginal: string,
  hojaGenerada: string,
): string {
  let resultado = hojaGenerada;
  const generadas = mapaCeldas(hojaGenerada);

  for (const grupo of gruposShared(hojaOriginal)) {
    if (grupo.maestro === undefined) continue;
    const maestroGenerado = generadas.get(grupo.maestro.referencia) ?? '';
    if (tieneFormula(maestroGenerado)) continue;

    for (const referencia of referenciasDeRango(hojaGenerada, grupo.maestro.rango)) {
      const celda = celdaUnica(resultado, referencia);
      const atributos = atributosFormula(celda);
      if (!/\bt="shared"/.test(atributos)) continue;
      if (atributos.match(/\bsi="([^"]+)"/)?.[1] !== grupo.si) continue;
      resultado = resultado.replace(celda, quitarFormulaDeCelda(celda));
    }
  }

  return resultado;
}

export function podarEntradasCalcChain(xml: string, referencias: readonly string[]): string {
  let resultado = xml;
  for (const referencia of new Set(referencias)) {
    resultado = resultado.replace(new RegExp(`<c r="${referencia}"[^>]*/>`), '');
  }
  return resultado;
}

function piezaRequerida(contenido: Buffer, nombre: string): PiezaZip {
  const pieza = leerZip(contenido).find((entrada) => entrada.nombre === nombre);
  if (pieza === undefined) throw new Error(`falta la pieza ${nombre} en el XLSX OP`);
  return pieza;
}

export function sincronizarCalculoOp(original: Buffer, salida: Buffer): Buffer {
  const hojaOriginal = piezaRequerida(original, PIEZA_HOJA_OP).datos.toString('utf8');
  const hojaGenerada = piezaRequerida(salida, PIEZA_HOJA_OP).datos.toString('utf8');
  const hojaSincronizada = convertirSharedSinMaestro(hojaOriginal, hojaGenerada);
  const perdidas = referenciasFormulasPerdidas(hojaOriginal, hojaSincronizada);
  const calcChainOriginal = piezaRequerida(original, PIEZA_CALCCHAIN_OP).datos.toString('utf8');
  const calcChainSincronizada = podarEntradasCalcChain(calcChainOriginal, perdidas);

  const reemplazos = new Map<string, string>([
    [PIEZA_HOJA_OP, hojaSincronizada],
    [PIEZA_CALCCHAIN_OP, calcChainSincronizada],
  ]);
  return escribirZip(
    leerZip(salida).map((pieza) => {
      const xml = reemplazos.get(pieza.nombre);
      return xml === undefined || xml === pieza.datos.toString('utf8')
        ? pieza
        : { ...pieza, datos: Buffer.from(xml, 'utf8') };
    }),
  );
}
