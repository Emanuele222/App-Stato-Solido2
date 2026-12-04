import { describe, expect, it } from 'vitest'
import { dot2, intersectConvexPolygons, norm2, norm3, polygonArea, scale2, type Vec2 } from '../../physics'
import { DERIVED_TONES, QUANTITIES, TOKENS } from '../../ui/theme'
import { A_PARAM, INITIAL_K_IN_PI_OVER_A, SHELLS_PARAM, type Lattice2DId } from './manifest'
import {
  analyzeK2D,
  boxesOverlapPx,
  BRILLOUIN_LABEL_VIEWPORTS,
  buildBrillouin2DModel,
  buildBrillouin3DModel,
  buildFoldedZone2D,
  interpolatedFoldPolygon,
  labelBoxPx,
  layoutBrillouin2DLabels,
  snapKToBraggLines,
  type Brillouin2DLabelColors
} from './model'
import { formatSliderUnit } from './SectionSlider'
import { useRecipBrillouinStore } from './store'

const TWO_PI = 2 * Math.PI

describe('recip-brillouin model — Zone 2D (dispensa §13, E33)', () => {
  it('apertura: quadrato a = 3 Å, 3 gusci, k nella 2ª zona', () => {
    const a = A_PARAM.initial
    const m = buildBrillouin2DModel('square', a, SHELLS_PARAM.initial)
    expect(m.zones.length).toBe(3)
    const expectedArea = (TWO_PI / a) ** 2
    for (const z of m.zones) {
      expect(z.area).toBeCloseTo(expectedArea, 7)
    }
    const k0 = Math.PI / a
    const kInit: [number, number] = [INITIAL_K_IN_PI_OVER_A[0] * k0, INITIAL_K_IN_PI_OVER_A[1] * k0]
    const ka = analyzeK2D(m.recip, m.braggLines, kInit)
    expect(ka.zoneIndex).toBe(2)
    expect(ka.hits.length).toBe(0)
  })

  it('esercizio E33 sul quadrato: bordi 1ª zona (±π/a), 2ª zona (±k_x±k_y = 2π/a), aree uguali a (2π/a)²', () => {
    const a = 2.5
    const m = buildBrillouin2DModel('square', a, 4)
    const expectedArea = (TWO_PI / a) ** 2
    expect(m.zoneAreaExpected).toBeCloseTo(expectedArea, 10)
    expect(m.zones.length).toBe(4)
    for (const z of m.zones) {
      expect(z.area).toBeCloseTo(expectedArea, 7)
    }

    const k0 = Math.PI / a
    // 1ª zona: |k_x|, |k_y| < π/a
    expect(analyzeK2D(m.recip, m.braggLines, [0.95 * k0, 0.95 * k0]).zoneIndex).toBe(1)
    // 2ª zona: |k_x| > π/a ma |k_x| + |k_y| < 2π/a
    expect(analyzeK2D(m.recip, m.braggLines, [1.3 * k0, 0.4 * k0]).zoneIndex).toBe(2)
    // 3ª zona: oltre |k_x| + |k_y| = 2π/a
    expect(analyzeK2D(m.recip, m.braggLines, [1.6 * k0, 0.7 * k0]).zoneIndex).toBe(3)

    // Rette di Bragg: guscio 1 = 4, guscio 2 = +4 (8), guscio 3 = +4 (12), guscio 4 = +8 (20)
    expect(buildBrillouin2DModel('square', a, 1).braggLines.length).toBe(4)
    expect(buildBrillouin2DModel('square', a, 2).braggLines.length).toBe(8)
    expect(buildBrillouin2DModel('square', a, 3).braggLines.length).toBe(12)
    expect(buildBrillouin2DModel('square', a, 4).braggLines.length).toBe(20)
  })

  it('tutti e 4 i reticoli 2D e gusci 1…4 agli estremi di a hanno aree tutte uguali a (2π)²/Ω₂', () => {
    const kinds: Lattice2DId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
    for (const kind of kinds) {
      for (const a of [A_PARAM.min, A_PARAM.max]) {
        const m = buildBrillouin2DModel(kind, a, 4)
        expect(m.zones.length).toBe(4)
        for (const z of m.zones) {
          expect(z.area / m.zoneAreaExpected).toBeCloseTo(1, 6)
        }
        // Anche la zona 2, 3 e 4 ripiegata ricopre esattamente la 1ª zona senza vuoti né sovrapposizioni
        const z1 = m.zones[0].pieces[0]
        for (const zn of m.zones.slice(1)) {
          const folded = buildFoldedZone2D(m.recip, zn)
          const areaSum = folded.reduce((s, f) => s + polygonArea(f.target), 0)
          expect(areaSum / m.zoneAreaExpected).toBeCloseTo(1, 6)
          // All'inizio (t = 0) sta sulla zona n, alla fine (t = 1) dentro la 1ª zona
          for (const f of folded) {
            const atEnd = interpolatedFoldPolygon(f, 1)
            const inter = intersectConvexPolygons(atEnd, z1)
            expect(polygonArea(inter)).toBeCloseTo(polygonArea(atEnd), 7)
          }
        }
      }
    }
  })

  it('aggancio al piano di Bragg e diffrazione k′ = k − G con |k′| = |k|', () => {
    const a = 3.0
    const m = buildBrillouin2DModel('square', a, 3)
    const k0 = Math.PI / a
    // Vicino al piano di Bragg k_x = π/a (G = (2π/a, 0))
    const snapped = snapKToBraggLines([k0 + 0.03, 0.45 * k0], m.braggLines, 0.08, m.windowHalf)
    expect(snapped.snapped).toBe(true)
    expect(snapped.k[0]).toBeCloseTo(k0, 10)
    expect(snapped.k[1]).toBeCloseTo(0.45 * k0, 10)

    const ka = analyzeK2D(m.recip, m.braggLines, snapped.k)
    expect(ka.hits.length).toBe(1)
    const hit = ka.hits[0]
    expect(hit.line.hk).toEqual([1, 0])
    expect(norm2(hit.kPrime)).toBeCloseTo(ka.kNorm, 10)
    expect(hit.lhs).toBeCloseTo(hit.rhs, 10)
    expect(dot2(hit.kPrime, hit.kPrime)).toBeCloseTo(dot2(ka.k, ka.k), 10)
    expect(hit.kPrime[0]).toBeCloseTo(-k0, 10)
    expect(hit.kPrime[1]).toBeCloseTo(0.45 * k0, 10)

    // Verifica il passo negativo: G = (-2π/a, 0) da k_x = -π/a
    const negSnap = snapKToBraggLines([-k0 - 0.02, 0.2], m.braggLines, 0.08, m.windowHalf)
    expect(negSnap.snapped).toBe(true)
    const kaNeg = analyzeK2D(m.recip, m.braggLines, negSnap.k)
    expect(kaNeg.hits[0].kPrime[0]).toBeCloseTo(k0, 10)
    expect(scale2(kaNeg.hits[0].line.g, 1)[0]).toBeCloseTo(-2 * k0, 10)
  })
})

describe('recip-brillouin model — Prima zona in 3D (r. 2381–2389)', () => {
  it('FCC: ottaedro troncato, 14 facce (8 esagoni + 6 quadrati), volume 4(2π/a)³, cammino L–Γ–X–W–K–Γ', () => {
    const a = 4.05
    const m = buildBrillouin3DModel('fcc', a)
    expect(m.totalFaces).toBe(14)
    expect(m.hexFaces).toBe(8)
    expect(m.squareFaces).toBe(6)
    expect(m.volumeFactor).toBe(4)
    expect(m.volume).toBeCloseTo(4 * (TWO_PI / a) ** 3, 7)
    expect(m.points.map((p) => p.label)).toEqual(['L', 'Γ', 'X', 'W', 'K'])
    expect(m.pathSegments.length).toBe(5)
  })

  it('BCC: dodecaedro rombico, 12 facce, volume 2(2π/a)³, punti Γ, H, N, P', () => {
    const a = 3.16
    const m = buildBrillouin3DModel('bcc', a)
    expect(m.totalFaces).toBe(12)
    expect(m.rhombicFaces).toBe(12)
    expect(m.volumeFactor).toBe(2)
    expect(m.volume).toBeCloseTo(2 * (TWO_PI / a) ** 3, 7)
    expect(m.points.map((p) => p.label)).toEqual(['Γ', 'H', 'N', 'P'])
    // H = (2π/a, 0, 0) sta esattamente sul poliedro (distanza |H| = 2π/a)
    const H = m.points.find((p) => p.label === 'H')!.k
    expect(norm3(H)).toBeCloseTo(TWO_PI / a, 10)
    expect(m.pathSegments.length).toBe(0)
  })

  it('SC: cubo, 6 facce, volume (2π/a)³, punti Γ, X, M, R sulle distanze esatte', () => {
    const a = 3.0
    const m = buildBrillouin3DModel('sc', a)
    expect(m.totalFaces).toBe(6)
    expect(m.squareFaces).toBe(6)
    expect(m.volumeFactor).toBe(1)
    expect(m.volume).toBeCloseTo((TWO_PI / a) ** 3, 8)
    expect(m.points.map((p) => p.label)).toEqual(['Γ', 'X', 'M', 'R'])
    const h = Math.PI / a
    const byLabel = new Map(m.points.map((p) => [p.label, p.k]))
    expect(norm3(byLabel.get('Γ')!)).toBe(0)
    expect(norm3(byLabel.get('X')!)).toBeCloseTo(h, 10)
    expect(norm3(byLabel.get('M')!)).toBeCloseTo(Math.SQRT2 * h, 10)
    expect(norm3(byLabel.get('R')!)).toBeCloseTo(Math.sqrt(3) * h, 10)
  })
})

const TEST_COLORS: Brillouin2DLabelColors = {
  origin: TOKENS.muted,
  zone1: TOKENS.text,
  zoneOther: TOKENS.textSoft,
  k: QUANTITIES.k.color,
  kPrime: DERIVED_TONES.kPrime.color,
  reciprocal: DERIVED_TONES.reciprocal.color
}

describe('recip-brillouin — layout anti-collisione, store e slider', () => {
  it('zero collisioni fra etichette 2D su tutti e 4 i reticoli, gusci 1..4 ed estremi di a', () => {
    const kinds: Lattice2DId[] = ['square', 'rectangular', 'hexagonal', 'oblique']
    for (const kind of kinds) {
      for (const a of [A_PARAM.min, A_PARAM.max]) {
        for (const shells of [1, 2, 3, 4]) {
          const m = buildBrillouin2DModel(kind, a, shells)
          const firstLine = m.braggLines[0]
          const outerLine = m.braggLines[m.braggLines.length - 1]
          const kStates: Vec2[] = [
            [0.25 * m.recip.a1[0], 0.18 * m.recip.a1[1]],
            scale2(firstLine.g, 0.5),
            scale2(outerLine.g, 0.5)
          ]
          for (const kCand of kStates) {
            const ka = analyzeK2D(m.recip, m.braggLines, kCand)
            const labels = layoutBrillouin2DLabels(m, ka, Math.min(2, shells), 0, TEST_COLORS)
            for (const vp of BRILLOUIN_LABEL_VIEWPORTS) {
              const boxes = labels.map((lb) => labelBoxPx(lb, m.windowHalf, vp.w, vp.h))
              for (const b of boxes) {
                expect(b.x0).toBeGreaterThanOrEqual(4)
                expect(b.x1).toBeLessThanOrEqual(vp.w - 4)
                expect(b.y0).toBeGreaterThanOrEqual(4)
                expect(b.y1).toBeLessThanOrEqual(vp.h - 4)
              }
              for (let i = 0; i < boxes.length; i++) {
                for (let j = i + 1; j < boxes.length; j++) {
                  expect(boxesOverlapPx(boxes[i], boxes[j], 2)).toBe(false)
                }
              }
            }
            for (let zi = 1; zi <= shells; zi++) {
              expect(labels.some((lb) => lb.text === String(zi))).toBe(true)
            }
          }
        }
      }
    }
  })

  it('etichette durante Ripiega: mostra k − G senza collisioni quando la zona coincide', () => {
    const m = buildBrillouin2DModel('square', A_PARAM.initial, 3)
    const k0 = Math.PI / A_PARAM.initial
    const ka = analyzeK2D(m.recip, m.braggLines, [1.28 * k0, 0.3 * k0])
    const labels = layoutBrillouin2DLabels(m, ka, 2, 1, TEST_COLORS)
    expect(labels.some((lb) => lb.text === 'k − G')).toBe(true)
    expect(labels.some((lb) => lb.id === 'origin-O')).toBe(true)
    for (const vp of BRILLOUIN_LABEL_VIEWPORTS) {
      const boxes = labels.map((lb) => labelBoxPx(lb, m.windowHalf, vp.w, vp.h))
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          expect(boxesOverlapPx(boxes[i], boxes[j], 2)).toBe(false)
        }
      }
    }
  })

  it('store setShells non emette pulse su a, aggiorna foldZone e azzera folded a 1 guscio', () => {
    const st = useRecipBrillouinStore
    st.setState({ shells: 3, foldZone: 3, folded: true, pulse: null })
    st.getState().setShells(2)
    expect(st.getState().shells).toBe(2)
    expect(st.getState().foldZone).toBe(2)
    expect(st.getState().folded).toBe(true)
    expect(st.getState().pulse).toBeNull()
    st.getState().setShells(1)
    expect(st.getState().folded).toBe(false)
    expect(st.getState().pulse).toBeNull()
  })

  it('formatSliderUnit non inserisce spazio prima di °', () => {
    expect(formatSliderUnit(120, 0, '°')).toBe('120°')
    expect(formatSliderUnit(3, 2, 'Å')).toBe('3,00\u00A0Å')
    expect(formatSliderUnit(3, 0, '')).toBe('3')
  })
})
