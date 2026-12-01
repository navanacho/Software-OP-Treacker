import { describe, expect, it } from 'vitest';
import { crearDetalle, crearMaterialDetalle } from '../../../test/ordenes/fixtures.ts';
import { proyectarVistaImpresion } from './modeloVistaImpresion.ts';

const CLAVES_OPERATIVAS = [
  'numeroOp',
  'cliente',
  'descripcionPieza',
  'codigoPlano',
  'fechaEntrega',
  'rutaEtapas',
  'materiales',
];

describe('proyectarVistaImpresion (C-16, D3, lista blanca)', () => {
  it('proyecta sólo los campos operativos del DTO, sin calcular ni redondear', () => {
    const vista = proyectarVistaImpresion(crearDetalle({
      numeroOp: '1871',
      clienteNombre: 'ACME',
      descripcionPieza: 'Eje especial',
      codigoPlano: 'PL-2026-045',
      fechaEntrega: '2026-12-24',
      comparativaPorEtapa: [{
        etapaId: 'e-1',
        nombreEtapa: 'Corte',
        horasVendidas: '7.50',
        horasReales: '6.125',
        desvioHoras: '-1.375',
        porcentajeConsumo: '81.66',
        alertaDesvio: false,
      }],
    }));

    expect(Object.keys(vista)).toEqual(CLAVES_OPERATIVAS);
    expect(vista.numeroOp).toBe('1871');
    expect(vista.cliente).toBe('ACME');
    expect(vista.descripcionPieza).toBe('Eje especial');
    expect(vista.codigoPlano).toBe('PL-2026-045');
    expect(vista.fechaEntrega).toBe('2026-12-24');
    expect(vista.rutaEtapas).toEqual([{ nombreEtapa: 'Corte', horasReales: '6.125' }]);
    expect(vista.materiales).toEqual([{ tipo: 'MP', descripcion: 'Acero', cantidad: '2.00', unidad: 'kg' }]);
  });

  it('conserva el orden del DTO para etapas y materiales y admite plano ausente', () => {
    const vista = proyectarVistaImpresion(crearDetalle({
      codigoPlano: null,
      comparativaPorEtapa: [
        { etapaId: 'e-1', nombreEtapa: 'Corte', horasVendidas: '1', horasReales: '2', desvioHoras: '1', porcentajeConsumo: null, alertaDesvio: false },
        { etapaId: null, nombreEtapa: 'Sin etapa', horasVendidas: '0', horasReales: '3', desvioHoras: '3', porcentajeConsumo: null, alertaDesvio: true },
      ],
      materiales: [
        crearMaterialDetalle({ id: 'm-1', descripcion: 'Acero', unidad: 'kg' }),
        crearMaterialDetalle({ id: 'm-2', descripcion: 'Cobre', unidad: null }),
      ],
    }));

    expect(vista.codigoPlano).toBe('ID Plano: S/P');
    expect(vista.rutaEtapas.map((etapa) => etapa.nombreEtapa)).toEqual(['Corte', 'Sin etapa']);
    expect(vista.rutaEtapas.map((etapa) => etapa.horasReales)).toEqual(['2', '3']);
    expect(vista.materiales.map((material) => material.descripcion)).toEqual(['Acero', 'Cobre']);
    expect(vista.materiales[1]?.unidad).toBeNull();
    expect(Object.keys(vista.rutaEtapas[0] ?? {})).toEqual(['nombreEtapa', 'horasReales']);
    expect(Object.keys(vista.materiales[0] ?? {})).toEqual(['tipo', 'descripcion', 'cantidad', 'unidad']);
  });

  it('excluye todos los importes del DTO aunque tengan valores distintivos', () => {
    const vista = proyectarVistaImpresion(crearDetalle({
      montoVendido: '111111.11',
      costoMaterialesCotizado: '222222.22',
      costoMaterialesReal: '333333.33',
      margenReal: '444444.44',
      tasaGlobalNoConfigurada: true,
      materiales: [crearMaterialDetalle({
        costoUnitarioCotizado: '555555.55',
        costoUnitarioReal: '666666.66',
        nroRemito: 'R-777',
        nt: 'NT-888',
      })],
    }));

    const serializado = JSON.stringify(vista);
    for (const prohibido of [
      '111111.11', '222222.22', '333333.33', '444444.44', '555555.55', '666666.66',
      'R-777', 'NT-888',
    ]) {
      expect(serializado, prohibido).not.toContain(prohibido);
    }

    const claves = new Set<string>();
    function recolectar(valor: unknown): void {
      if (Array.isArray(valor)) {
        valor.forEach(recolectar);
      } else if (typeof valor === 'object' && valor !== null) {
        for (const [clave, contenido] of Object.entries(valor)) {
          claves.add(clave);
          recolectar(contenido);
        }
      }
    }
    recolectar(vista);
    for (const clave of [
      'montoVendido', 'costoMaterialesCotizado', 'costoMaterialesReal', 'margenReal',
      'costos', 'horasVendidas', 'desvioHoras', 'porcentajeConsumo', 'alertaDesvio',
      'costoUnitarioCotizado', 'costoUnitarioReal', 'tasaGlobalNoConfigurada',
      'nroRemito', 'nroFactura', 'nt', 'po', 'id', 'ordenId',
    ]) {
      expect(claves.has(clave), clave).toBe(false);
    }
    expect(vista.materiales).toHaveLength(1);
  });

  it('trabaja con listas vacías y preserva la unidad nula del material', () => {
    const vista = proyectarVistaImpresion(crearDetalle({
      comparativaPorEtapa: [],
      materiales: [crearMaterialDetalle({ descripcion: 'Sin unidad', unidad: null })],
    }));

    expect(vista.rutaEtapas).toEqual([]);
    expect(vista.materiales).toEqual([{ tipo: 'MP', descripcion: 'Sin unidad', cantidad: '2.00', unidad: null }]);
  });
});
