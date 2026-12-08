import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = resolve(process.cwd());
const globalCss = readFileSync(join(raiz, 'src/global.css'), 'utf8');

function bloque(selector: string, fuente = globalCss): string {
  const inicio = fuente.indexOf(selector);
  if (inicio < 0) return '';
  const llave = fuente.indexOf('{', inicio);
  let profundidad = 0;
  for (let i = llave; i < fuente.length; i += 1) {
    const ch = fuente[i];
    if (ch === '{') profundidad += 1;
    if (ch === '}') {
      profundidad -= 1;
      if (profundidad === 0) return fuente.slice(llave + 1, i);
    }
  }
  return '';
}

function bloqueMedia(condicion: string): string {
  return bloque(`@media (${condicion})`);
}

describe('tokens del design system en global.css', () => {
  it('declara tokens claros, tipografía y helpers de layout en :root', () => {
    const root = bloque(':root');
    expect(root).toContain('--bg: #e9edf0');
    expect(root).toContain('--surface: #ffffff');
    expect(root).toContain('--head: #13202b');
    expect(root).toContain('--ink: #16212a');
    expect(root).toContain('--mute: #5a6772');
    expect(root).toContain('--line: #cfd7dd');
    expect(root).toContain('--track: #dde3e8');
    expect(root).toContain('--yel: #f2b705');
    expect(root).toContain('--accent: #1f5f8b');
    expect(root).toContain('--ok: #2e7d52');
    expect(root).toContain('--warn: #b7791f');
    expect(root).toContain('--bad: #c0392b');
    expect(root).toContain('--done: #6b7780');
    expect(root).toContain("--font-display: 'Barlow Condensed', Barlow, sans-serif");
    expect(root).toContain("--font-body: 'Barlow', system-ui, sans-serif");
    expect(root).toContain('--space-1: 4px');
    expect(root).toContain('--hazard: repeating-linear-gradient(-45deg, var(--yel) 0 14px, #1b1b1b 14px 28px)');
  });

  it('declara variante oscura por atributo [data-theme="dark"]', () => {
    const oscuro = bloque('[data-theme="dark"]');
    expect(oscuro).toContain('--bg: #0f1418');
    expect(oscuro).toContain('--surface: #1a2229');
    expect(oscuro).toContain('--head: #0a0f13');
    expect(oscuro).toContain('--ink: #e8edf0');
    expect(oscuro).toContain('--mute: #93a1aa');
    expect(oscuro).toContain('--line: #2c373e');
    expect(oscuro).toContain('--track: #2a343b');
    expect(oscuro).toContain('--accent: #5aa8d8');
    expect(oscuro).toContain('--ok: #4fbf82');
    expect(oscuro).toContain('--warn: #e0a63a');
    expect(oscuro).toContain('--bad: #ee6a5a');
    expect(oscuro).toContain('--done: #8997a0');
  });

  it('declara variante oscura por prefers-color-scheme: dark', () => {
    const media = bloqueMedia('prefers-color-scheme: dark');
    expect(media).toContain(':root');
    expect(media).toContain('--bg: #0f1418');
    expect(media).toContain('--surface: #1a2229');
    expect(media).toContain('--head: #0a0f13');
    expect(media).toContain('--ink: #e8edf0');
    expect(media).toContain('--mute: #93a1aa');
    expect(media).toContain('--line: #2c373e');
    expect(media).toContain('--track: #2a343b');
    expect(media).toContain('--accent: #5aa8d8');
    expect(media).toContain('--ok: #4fbf82');
    expect(media).toContain('--warn: #e0a63a');
    expect(media).toContain('--bad: #ee6a5a');
    expect(media).toContain('--done: #8997a0');
  });

  it('no define clases globales del prototipo en global.css', () => {
    for (const clase of ['.wrap', '.card', '.kpis', '.st']) {
      expect(globalCss, `global.css define ${clase}`).not.toMatch(new RegExp(`\\${clase}\\s*\\{`));
    }
  });
});
