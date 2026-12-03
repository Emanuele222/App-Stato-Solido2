import { describe, expect, it } from 'vitest'
import { computeCrystallographyPreview, getCrystallographyPreview, getCrystallographyResting } from './crystalPreviews'

/** Contesto 2D finto: accetta ogni chiamata e ogni assegnazione (i test girano senza DOM). */
function fakeContext(): CanvasRenderingContext2D {
  const calls: string[] = []
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(target, prop) {
      if (prop === '__calls') return calls
      if (prop in target) return target[prop as string]
      if (prop === 'measureText') return (t: string) => ({ width: t.length * 7 })
      return (..._args: unknown[]) => {
        calls.push(String(prop))
      }
    },
    set(target, prop, value) {
      target[prop as string] = value
      return true
    }
  }
  return new Proxy({}, handler) as unknown as CanvasRenderingContext2D
}

describe('home/crystalPreviews: miniature del capitolo «Cristallografia» (incarico 18)', () => {
  it('una miniatura per sezione, nell’ordine del registro, tutte con disegno libero', () => {
    const items = computeCrystallographyPreview()
    expect(items.map((x) => x.id)).toEqual(['crystal-bravais-2d', 'crystal-cells', 'crystal-cubic-hcp', 'crystal-structures', 'crystal-miller'])
    for (const it of items) expect(typeof it.draw).toBe('function')
  })

  it('ogni schizzo si disegna senza errori e disegna qualcosa, anche in un riquadro piccolo', () => {
    for (const it of [...computeCrystallographyPreview(), getCrystallographyResting()]) {
      for (const size of [
        { w: 320, h: 150 },
        { w: 120, h: 60 }
      ]) {
        const ctx = fakeContext()
        expect(() => it.draw!(ctx, size)).not.toThrow()
        const calls = (ctx as unknown as { __calls: string[] }).__calls
        expect(calls.filter((c) => c === 'stroke' || c === 'fill').length).toBeGreaterThan(3)
      }
    }
  })

  it('memorizza in cache le miniature', () => {
    expect(getCrystallographyPreview()).toBe(getCrystallographyPreview())
    expect(getCrystallographyResting()).toBe(getCrystallographyResting())
  })
})
