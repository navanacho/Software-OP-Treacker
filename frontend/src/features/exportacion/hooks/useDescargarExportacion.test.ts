import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDescargarExportacion } from './useDescargarExportacion.ts';

const ordenId = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';

interface ClicAncla {
  href: string;
  download: string;
}

function prepararUrl() {
  const crear = vi.fn(() => 'blob:velco-test');
  const revocar = vi.fn();
  vi.stubGlobal(
    'URL',
    class URLStub extends URL {
      static override createObjectURL = crear;
      static override revokeObjectURL = revocar;
    },
  );
  return { crear, revocar };
}

function espiarClics(): ClicAncla[] {
  const clics: ClicAncla[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clics.push({ href: this.href, download: this.download });
  });
  return clics;
}

function respuesta(nombre: string | null, status = 200, cuerpo: unknown = 'archivo'): Response {
  const cabeceras = new Headers();
  if (nombre !== null) cabeceras.set('content-disposition', `attachment; filename="${nombre}"`);
  const texto = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
  return new Response(texto, { status, headers: cabeceras });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useDescargarExportacion (C-16, D1/D4/D5)', () => {
  it('pide la variante costeo y guarda con el nombre del encabezado', async () => {
    const { crear, revocar } = prepararUrl();
    const clics = espiarClics();
    const fetchMock = vi.fn(async () => respuesta('COSTEO_1871_Metalurgica.xlsx'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useDescargarExportacion());
    await act(async () => {
      await result.current.descargar(ordenId, 'costeo');
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(`/api/ops/${ordenId}/export?variante=costeo`);
    expect(clics).toEqual([{ href: 'blob:velco-test', download: 'COSTEO_1871_Metalurgica.xlsx' }]);
    expect(crear).toHaveBeenCalledTimes(1);
    expect(revocar).toHaveBeenCalledWith('blob:velco-test');
    expect(result.current.error).toBeNull();
  });

  it('500 tipado muestra el copy del mapper, no guarda archivo y revoca la URL', async () => {
    const { revocar } = prepararUrl();
    const clics = espiarClics();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respuesta(null, 500, {
        error: 'plantilla_no_encontrada',
        message: 'EXCEL_TEMPLATES_DIR \\\\servidor\\plantilla.xlsx',
      })),
    );

    const { result } = renderHook(() => useDescargarExportacion());
    await act(async () => {
      await result.current.descargar(ordenId, 'op');
    });

    expect(result.current.error).toBe(
      'No se pudo generar el archivo: falta la plantilla oficial. Contactá a administración y volvé a intentar más tarde.',
    );
    expect(result.current.error).not.toContain('EXCEL_TEMPLATES_DIR');
    expect(clics).toEqual([]);
    expect(revocar).toHaveBeenCalledWith('blob:velco-test');
  });

  it('500 genérico muestra el copy del mapper sin guardar archivo', async () => {
    const { revocar } = prepararUrl();
    const clics = espiarClics();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respuesta(null, 500, { error: 'otro_error', message: 'ruta privada' })),
    );

    const { result } = renderHook(() => useDescargarExportacion());
    await act(async () => {
      await result.current.descargar(ordenId, 'costeo');
    });

    expect(result.current.error).toBe(
      'No se pudo generar el archivo por un problema del servicio. Intentá de nuevo en unos minutos; si persiste, contactá a administración.',
    );
    expect(clics).toEqual([]);
    expect(revocar).toHaveBeenCalledWith('blob:velco-test');
  });

  it('rechaza cabecera ausente o insegura sin guardar archivo', async () => {
    for (const cabecera of [null, '../COSTEO.xlsx', 'C:\\plantillas\\COSTEO.xlsx']) {
      const clics = espiarClics();
      vi.stubGlobal('fetch', vi.fn(async () => respuesta(cabecera)));
      const { result } = renderHook(() => useDescargarExportacion());
      await act(async () => {
        await result.current.descargar(ordenId, 'op');
      });
      expect(result.current.error).toBe(
        'No se pudo generar el archivo por un problema del servicio. Intentá de nuevo en unos minutos; si persiste, contactá a administración.',
      );
      expect(clics).toEqual([]);
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });

  it('fallo de red muestra error accionable con una sola petición y sin reintentos', async () => {
    const clics = espiarClics();
    const fetchMock = vi.fn(async () => {
      throw new Error('network down');
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useDescargarExportacion());
    await act(async () => {
      await result.current.descargar(ordenId, 'costeo');
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe(
      'No se pudo generar el archivo por un problema del servicio. Intentá de nuevo en unos minutos; si persiste, contactá a administración.',
    );
    expect(clics).toEqual([]);
  });

  it('dos variantes consecutivas hacen dos peticiones y guardan cada nombre', async () => {
    const { crear, revocar } = prepararUrl();
    const clics = espiarClics();
    const fetchMock = vi
      .fn(async (_url: string) => respuesta('COSTEO_primero.xlsx'))
      .mockResolvedValueOnce(respuesta('COSTEO_1871.xlsx'))
      .mockResolvedValueOnce(respuesta('OP_1871.xlsx'));
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useDescargarExportacion());
    await act(async () => {
      await result.current.descargar(ordenId, 'costeo');
    });
    await act(async () => {
      await result.current.descargar(ordenId, 'op');
    });

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      `/api/ops/${ordenId}/export?variante=costeo`,
      `/api/ops/${ordenId}/export?variante=op`,
    ]);
    expect(clics.map((clic) => clic.download)).toEqual(['COSTEO_1871.xlsx', 'OP_1871.xlsx']);
    expect(crear).toHaveBeenCalledTimes(2);
    expect(revocar).toHaveBeenCalledTimes(2);
  });

  it('404 y 422 muestran su copy y limpian el error recién en una nueva pulsación', async () => {
    const casos = [
      [404, 'No se encontró la orden. Verificá el N° de OP e intentá de nuevo.'],
      [422, 'La solicitud de exportación no es válida. Volvé al detalle de la OP e intentá de nuevo.'],
    ] as const;

    for (const [status, esperado] of casos) {
      prepararUrl();
      const clics = espiarClics();
      const fetchMock = vi
        .fn(async () => respuesta(null, status, { message: 'detalle interno' }))
        .mockResolvedValueOnce(respuesta(null, status, { message: 'detalle interno' }))
        .mockResolvedValueOnce(respuesta('OP_recuperado.xlsx'));
      vi.stubGlobal('fetch', fetchMock);

      const { result } = renderHook(() => useDescargarExportacion());
      await act(async () => {
        await result.current.descargar(ordenId, 'op');
      });
      expect(result.current.error).toBe(esperado);
      expect(clics).toEqual([]);
      expect(fetchMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current.descargar(ordenId, 'op');
      });
      expect(result.current.error).toBeNull();
      expect(clics).toEqual([{ href: 'blob:velco-test', download: 'OP_recuperado.xlsx' }]);
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    }
  });
});
