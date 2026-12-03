import { describe, expect, it } from 'vitest'
import { DERIVED_TONES, QUANTITIES, SPECIES, TOKENS, isQuantityId, quantityColor, speciesCss, themeCss, toneColor } from './theme'

describe('ui/theme: grandezze fononiche e toni derivati', () => {
  it('espone tutte le 10 nuove grandezze fononiche e i 5 toni derivati con hex validi', () => {
    const expectedPhononQuantities = [
      'omega',
      'omegaOpt',
      'C',
      'M',
      'm',
      'u',
      'vp',
      'T',
      'Theta',
      'CV'
    ] as const
    const hexRe = /^#[0-9a-f]{6}$/i

    for (const id of expectedPhononQuantities) {
      expect(isQuantityId(id)).toBe(true)
      expect(quantityColor(id)).toMatch(hexRe)
    }

    const expectedTones = [
      'acousticTransverse',
      'opticalTransverse',
      'lightLine',
      'vanHoveDos',
      'activatedModes'
    ] as const
    for (const id of expectedTones) {
      expect(toneColor(id)).toMatch(hexRe)
      expect(DERIVED_TONES[id].from).toBeTruthy()
    }
  })

  it('mantiene colori distinti tra tutte le grandezze di QUANTITIES e li inietta in themeCss', () => {
    const colors = Object.values(QUANTITIES).map((q) => q.color.toLowerCase())
    expect(new Set(colors).size).toBe(colors.length)

    const css = themeCss()
    expect(css).toContain('--q-omega:#72d67c;')
    expect(css).toContain('--q-omegaOpt:#f59e56;')
    expect(css).toContain('--q-u:#c9e663;')
    expect(css).toContain('--q-Theta:#a07ef5;')
    expect(css).toContain('--q-CV:#45b7f7;')
    expect(css).toContain('[data-q="CV"]{--q:var(--q-CV)}')
    expect(css).toContain('--tone-acoustic-transverse:#a8e6ae;')
    expect(css).toContain('--tone-light-line:#f9e28b;')
    expect(css).toContain('--tone-van-hove-dos:#8cd4fa;')
  })
})

/** Distanza percettiva ΔE*ab (CIE 1976) fra due colori #rrggbb, illuminante D65. */
function deltaE(h1: string, h2: string): number {
  const lab = (hex: string): [number, number, number] => {
    const n = parseInt(hex.slice(1), 16)
    const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    })
    const [r, g, b] = lin
    const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047
    const y = r * 0.2126 + g * 0.7152 + b * 0.0722
    const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883
    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
  }
  const a = lab(h1)
  const b = lab(h2)
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const lin = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
}

/** Rapporto di contrasto WCAG fra un colore e il fondo. */
function contrastOnBg(hex: string): number {
  const l1 = luminance(hex)
  const l2 = luminance(TOKENS.bg)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

describe('ui/theme: grandezze di Cristallografia e Reticolo reciproco (incarico 18)', () => {
  const newQuantities = ['hkl', 'lambda', 'braggAngle', 'SG', 'fj', 'rAtom'] as const
  const newTones = ['reciprocal', 'kPrime', 'dSpacing'] as const
  const allNew: string[] = [...newQuantities.map((q) => QUANTITIES[q].color), ...newTones.map((t) => DERIVED_TONES[t].color)]

  it('le sei grandezze nuove esistono, con colori unici in tutta la tabella', () => {
    for (const id of newQuantities) expect(isQuantityId(id)).toBe(true)
    const everything = [...Object.values(QUANTITIES).map((q) => q.color), ...Object.values(DERIVED_TONES).map((t) => t.color)].map((c) =>
      c.toLowerCase()
    )
    expect(new Set(everything).size).toBe(everything.length)
  })

  it('i toni derivati nuovi dichiarano la grandezza di partenza', () => {
    expect(DERIVED_TONES.reciprocal.from).toBe('a')
    expect(DERIVED_TONES.kPrime.from).toBe('k')
    expect(DERIVED_TONES.dSpacing.from).toBe('hkl')
  })

  it('le tinte nuove stanno lontane da a, k e n, che compaiono nelle stesse scene (ΔE ≥ 25)', () => {
    for (const c of allNew) {
      for (const ref of ['a', 'k', 'n'] as const) {
        expect(deltaE(c, QUANTITIES[ref].color)).toBeGreaterThanOrEqual(25)
      }
    }
  })

  it('le tinte nuove si distinguono fra loro (ΔE ≥ 20) e sono leggibili sul fondo (contrasto ≥ 4,5)', () => {
    for (let i = 0; i < allNew.length; i++) {
      expect(contrastOnBg(allNew[i])).toBeGreaterThanOrEqual(4.5)
      for (let j = i + 1; j < allNew.length; j++) expect(deltaE(allNew[i], allNew[j])).toBeGreaterThanOrEqual(20)
    }
  })

  it('le specie atomiche sono toni neutri (saturazione bassa), distinti fra loro e leggibili', () => {
    const fills = Object.values(SPECIES).map((sp) => sp.fill)
    expect(new Set(fills).size).toBe(fills.length)
    for (const sp of Object.values(SPECIES)) {
      for (const hex of [sp.fill, sp.stroke]) {
        const n = parseInt(hex.slice(1), 16)
        const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
        expect(Math.max(...ch) - Math.min(...ch)).toBeLessThanOrEqual(24)
      }
      expect(contrastOnBg(sp.fill)).toBeGreaterThanOrEqual(3)
    }
    expect(deltaE(SPECIES.A.fill, SPECIES.B.fill)).toBeGreaterThanOrEqual(30)
    expect(speciesCss()).toContain('--species-a:')
  })

  it('themeCss inietta le nuove grandezze e i toni', () => {
    const css = themeCss()
    expect(css).toContain('--q-hkl:')
    expect(css).toContain('[data-q="braggAngle"]{--q:var(--q-braggAngle)}')
    expect(css).toContain('--tone-reciprocal:')
    expect(css).toContain('--tone-k-prime:')
    expect(css).toContain('--tone-d-spacing:')
  })
})
