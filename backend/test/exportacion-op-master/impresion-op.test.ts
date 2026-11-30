import { afterAll, describe, expect, it } from 'vitest';
import { construirModeloPlanilla, type EntradaModeloPlanilla } from '@velco/domain';
import { mapearModeloACeldas } from '../../src/features/exportacion/excel/mapeo.ts';
import {
  generarOp,
  verificarArtefactoImprimibleOp,
} from '../../src/features/exportacion/excel/op.ts';
import { escribirZip, leerZip } from '../../src/features/exportacion/excel/zip.ts';
import {
  copiaTemporal,
  crearTemporal,
  entradaOperativa,
  limpiarTemporal,
  mutarPieza,
  PIEZA_HOJA_OP,
  PIEZA_LIBRO_OP,
} from './soporte.ts';

const temporal = crearTemporal();
afterAll(() => limpiarTemporal(temporal));

function generar(cambios: Partial<EntradaModeloPlanilla> = {}): Buffer {
  const entrada = entradaOperativa(cambios);
  const modelo = construirModeloPlanilla(entrada);
  return generarOp(
    copiaTemporal(temporal),
    mapearModeloACeldas(modelo),
    modelo.variante === 'operativa' ? modelo.codigoPlano : null,
  );
}

describe('C-15/6.1 artefacto imprimible de OP generado', () => {
  it('6.1 el archivo generado conserva el área de impresión, una sola hoja 1640 y ningún paquete incrustado', () => {
    const salida = generar();
    const informe = verificarArtefactoImprimibleOp(salida);

    expect(salida.subarray(0, 4).toString('latin1')).toBe('PK\u0003\u0004');
    expect(informe.conforme).toBe(true);
    expect(informe.motivos).toEqual([]);
    expect(informe.areaImpresion).toBe("'1640'!$A:$S");
    expect(informe.hojas).toEqual(['1640']);
    expect(informe.piezasIncrustadas).toEqual([]);
    expect(leerZip(salida).some((pieza) => pieza.nombre === 'xl/worksheets/sheet2.xml')).toBe(false);
  });

  it('6.1 TRIANGULATE otra OP con plano nulo produce el mismo contrato de impresión', () => {
    const salida = generar({
      numeroOp: 'OP-2026-002',
      cliente: 'Beta Metalúrgica',
      codigoPlano: null,
      descripcionPieza: 'Bracket de soporte',
    });
    const informe = verificarArtefactoImprimibleOp(salida);

    expect(informe.conforme).toBe(true);
    expect(informe.motivos).toEqual([]);
    expect(informe.areaImpresion).toBe("'1640'!$A:$S");
    expect(informe.hojas).toEqual(['1640']);
    expect(informe.piezasIncrustadas).toEqual([]);
  });

  it('6.1 TRIANGULATE una tercera OP con etapas y materiales distintos mantiene el contrato', () => {
    const salida = generar({
      numeroOp: 'OP-2026-003',
      cliente: 'Gamma SRL',
      codigoPlano: 'PL-2026-099',
      descripcionPieza: 'Tambor de elevación',
      comparativa: [
        {
          etapaId: 'e1',
          nombreEtapa: 'Mecanizado',
          horasVendidas: '2.00',
          horasReales: '1.50',
          desvioHoras: '-0.50',
          porcentajeConsumo: '75.00',
          alertaDesvio: false,
        },
      ],
      materiales: [
        {
          tipo: 'TERCERIZADOS',
          descripcion: 'Rectificado',
          cantidad: '4.0000',
          unidad: 'UN',
          costoUnitarioCotizado: '10.0000',
          costoUnitarioReal: null,
        },
      ],
    });
    const informe = verificarArtefactoImprimibleOp(salida);

    expect(informe.conforme).toBe(true);
    expect(informe.areaImpresion).toBe("'1640'!$A:$S");
    expect(informe.hojas).toEqual(['1640']);
    expect(informe.piezasIncrustadas).toEqual([]);
  });

  it('6.1 el verificador rechaza un área de impresión modificada en el archivo generado', () => {
    const alterado = mutarPieza(generar(), PIEZA_LIBRO_OP, (datos) =>
      Buffer.from(datos.toString('utf8').replace("'1640'!$A:$S", "'1640'!$A:$T"), 'utf8'),
    );
    const informe = verificarArtefactoImprimibleOp(alterado);

    expect(informe.conforme).toBe(false);
    expect(informe.motivos.some((motivo) => motivo.includes('area_de_impresion'))).toBe(true);
  });

  it('6.1 el verificador rechaza una hoja resumen y un xlsx incrustado en el archivo generado', () => {
    const original = generar();
    const piezas = leerZip(original);
    const hoja = piezas.find((pieza) => pieza.nombre === PIEZA_HOJA_OP);
    if (hoja === undefined) throw new Error('falta la hoja 1640 en la salida generada');
    const conExtra = escribirZip([
      ...piezas,
      { ...hoja, nombre: 'resumen.xlsx', datos: Buffer.from('PK\u0003\u0004', 'latin1') },
    ]);
    const informe = verificarArtefactoImprimibleOp(conExtra);

    expect(informe.conforme).toBe(false);
    expect(informe.piezasIncrustadas).toEqual(['resumen.xlsx']);
    expect(informe.motivos.some((motivo) => motivo.includes('pieza_incrustada'))).toBe(true);
  });
});
