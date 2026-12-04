/**
 * Test dei numeri della dispensa (§11, §12–§14), geometria 3D/2D e stato
 * per «Direzioni e piani: indici di Miller».
 */
import { describe, expect, it, vi } from 'vitest'
import {
  dSpacingCubic,
  dSpacingHexagonal,
  dSpacingOrthogonal,
  dot3,
  gVector3D,
  norm3,
  sub3,
  type Vec3
} from '../../physics'
import { renderTex } from '../../ui/katex'
import { QUANTITIES } from '../../ui/theme'
import {
  dSpacingFormula,
  DIRECTION_FORMULA,
  FAMILY_2D_FORMULA,
  MILLER_DEFINITION_FORMULA,
  NORMAL_ANGLE_FORMULA
} from './formulas'
import { SectionSlider, formatSliderUnit } from './SectionSlider'
import { FINITE_INTERCEPTS, MILLER_PRESETS, NON_CUBIC_DEFAULTS, NON_CUBIC_SYSTEMS } from './manifest'
import { strings as millerStrings } from './strings'
import {
  analyze2DFamily,
  analyzeDirection,
  analyzeMillerPlane,
  buildMillerScene,
  cellPlaneFamily,
  computeDSpacingSegment,
  formatIndicesText,
  formatInterceptText,
  minBoxClearance,
  projectSceneLabelBoxes,
  snapIntercept,
  texIndices
} from './model'
import { useMillerStore } from './store'

describe('tabella §11 e indici di Miller', () => {
  it('verifica tutte le 9 righe della tabella §11 (intercette, reciproci, mcm, hkl)', () => {
    const expected: Record<string, { hkl: Vec3; mult: number }> = {
      p100: { hkl: [1, 0, 0], mult: 1 },
      p110: { hkl: [1, 1, 0], mult: 1 },
      p111: { hkl: [1, 1, 1], mult: 1 },
      p200: { hkl: [2, 0, 0], mult: 1 },
      p210: { hkl: [2, 1, 0], mult: 1 },
      p102: { hkl: [1, 0, 2], mult: 1 },
      'p-102': { hkl: [-1, 0, 2], mult: 1 },
      p233: { hkl: [2, 3, 3], mult: 6 },
      p221: { hkl: [2, 2, 1], mult: 1 }
    }

    for (const preset of MILLER_PRESETS) {
      const system = preset.oblique ? 'triclinic' : 'cubic'
      const an = analyzeMillerPlane({
        mode: 'intercepts',
        intercepts: preset.intercepts,
        hklInput: [1, 1, 1],
        a: 4.0,
        system,
        cellParams: preset.oblique ? NON_CUBIC_DEFAULTS.triclinic : NON_CUBIC_DEFAULTS.tetragonal
      })
      expect(an.valid).toBe(true)
      expect(an.cellValid).toBe(true)
      expect(an.hkl).toEqual(expected[preset.id].hkl)
      expect(an.multiplier).toBe(expected[preset.id].mult)
    }
  })

  it('(200) da ½ ∞ ∞ non è ridotto, dà d₂₀₀ = d₁₀₀/2 e 3 piani nella cella (x = 0, ½, 1)', () => {
    const a = 4.0
    const p100 = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [1, Infinity, Infinity],
      hklInput: [1, 0, 0],
      a,
      system: 'cubic',
      cellParams: NON_CUBIC_DEFAULTS.tetragonal
    })
    const p200 = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [0.5, Infinity, Infinity],
      hklInput: [2, 0, 0],
      a,
      system: 'cubic',
      cellParams: NON_CUBIC_DEFAULTS.tetragonal
    })
    expect(p200.hkl).toEqual([2, 0, 0])
    expect(p200.commonFactor).toBe(2)
    expect(p200.dSpacing).toBeCloseTo(p100.dSpacing! / 2, 12)
    expect(p200.dSpacing).toBeCloseTo(a / 2, 12)

    const fam = cellPlaneFamily(p200.cell, p200.hkl, p200.multiplier)
    expect(fam.planes.map((pl) => pl.m)).toEqual([0, 1, 2])
    expect(fam.primaryM).toBe(1)
  })

  it('aggancio delle intercette a ±¼, ±⅓, ±½, ±1, ±2, ±3 e ∞ oltre la soglia', () => {
    for (const v of FINITE_INTERCEPTS) {
      expect(snapIntercept(v)).toBeCloseTo(v, 12)
    }
    expect(snapIntercept(0)).not.toBe(0)
    expect(Math.abs(snapIntercept(0))).toBeCloseTo(0.25, 12)
    expect(snapIntercept(3.25)).toBe(Infinity)
    expect(snapIntercept(-3.25)).toBe(Infinity)
    expect(formatInterceptText(0.5)).toBe('½')
    expect(formatInterceptText(-1 / 3)).toBe('−⅓')
    expect(formatInterceptText(Infinity)).toBe('∞')
    expect(formatIndicesText([-1, 0, 2])).toBe('(1\u030402)')
    expect(texIndices([-1, 0, 2])).toBe('(\\bar{1}02)')
  })
})

describe('direzioni [uvw], molteplicità cubiche 6 / 12 / 8 e angolo [hkl]–normale', () => {
  it('molteplicità cubiche ⟨100⟩ = 6, ⟨110⟩ = 12, ⟨111⟩ = 8', () => {
    const d100 = analyzeDirection({ mode: 'uvw', uvwInput: [1, 0, 0], p1: [0, 0, 0], p2: [1, 0, 0], system: 'cubic' })
    const d110 = analyzeDirection({ mode: 'uvw', uvwInput: [1, 1, 0], p1: [0, 0, 0], p2: [1, 1, 0], system: 'cubic' })
    const d111 = analyzeDirection({ mode: 'uvw', uvwInput: [1, 1, 1], p1: [0, 0, 0], p2: [1, 1, 1], system: 'cubic' })
    expect(d100.multiplicity).toBe(6)
    expect(d110.multiplicity).toBe(12)
    expect(d111.multiplicity).toBe(8)
  })

  it('direzioni da P₁ a P₂ della dispensa: [210], [112], [1̄1̄0] e [2 1̄ 2̄]', () => {
    const d210 = analyzeDirection({ mode: 'points', uvwInput: [1, 0, 0], p1: [0, 0, 0], p2: [1, 0.5, 0], system: 'cubic' })
    expect(d210.uvw).toEqual([2, 1, 0])

    const d112 = analyzeDirection({ mode: 'points', uvwInput: [1, 0, 0], p1: [0, 0, 0], p2: [0.5, 0.5, 1], system: 'cubic' })
    expect(d112.uvw).toEqual([1, 1, 2])

    const dm1m10 = analyzeDirection({ mode: 'points', uvwInput: [1, 0, 0], p1: [1, 1, 0], p2: [0, 0, 0], system: 'cubic' })
    expect(dm1m10.uvw).toEqual([-1, -1, 0])

    const e10 = analyzeDirection({ mode: 'points', uvwInput: [1, 0, 0], p1: [0, 0.5, 1], p2: [1, 0, 0], system: 'cubic' })
    expect(e10.uvw).toEqual([2, -1, -2])
  })

  it('[233] ⊥ (233) nel cubico (0,00°), ma angolo non nullo nel tetragonale con c ≠ a e obliquo (221)', () => {
    const cubic233 = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [3, 2, 2],
      hklInput: [2, 3, 3],
      a: 4.0,
      system: 'cubic',
      cellParams: NON_CUBIC_DEFAULTS.tetragonal
    })
    expect(cubic233.angleToNormalDeg).toBe(0)
    expect(cubic233.dSpacing).toBeCloseTo(dSpacingCubic(4.0, [2, 3, 3]), 12)

    const tet233 = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [3, 2, 2],
      hklInput: [2, 3, 3],
      a: 4.0,
      system: 'tetragonal',
      cellParams: { ...NON_CUBIC_DEFAULTS.tetragonal, cRatio: 1.5 }
    })
    expect(tet233.angleToNormalDeg!).toBeCloseTo(22.28, 2)
    expect(tet233.dSpacing).toBeCloseTo(dSpacingOrthogonal(4.0, 4.0, 6.0, [2, 3, 3]), 12)

    const hex111 = analyzeMillerPlane({
      mode: 'hkl',
      intercepts: [1, 1, 1],
      hklInput: [1, 1, 1],
      a: 3.5,
      system: 'hexagonal',
      cellParams: NON_CUBIC_DEFAULTS.hexagonal
    })
    expect(hex111.dSpacing).toBeCloseTo(dSpacingHexagonal(3.5, 3.5 * NON_CUBIC_DEFAULTS.hexagonal.cRatio, [1, 1, 1]), 12)

    const obl221 = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [0.5, 0.5, 1],
      hklInput: [2, 2, 1],
      a: 4.0,
      system: 'triclinic',
      cellParams: NON_CUBIC_DEFAULTS.triclinic
    })
    expect(obl221.cellValid).toBe(true)
    expect(obl221.angleToNormalDeg!).toBeGreaterThan(5)
  })
})

describe('scena 3D, segmento d (colore hkl) e casi limite', () => {
  it('il segmento d ha lunghezza esatta d_hkl, è perpendicolare ai piani ed è in colore QUANTITIES.hkl', () => {
    for (const preset of MILLER_PRESETS) {
      const system = preset.oblique ? 'triclinic' : 'cubic'
      const an = analyzeMillerPlane({
        mode: 'intercepts',
        intercepts: preset.intercepts,
        hklInput: [1, 1, 1],
        a: 4.0,
        system,
        cellParams: preset.oblique ? NON_CUBIC_DEFAULTS.triclinic : NON_CUBIC_DEFAULTS.tetragonal
      })
      const fam = cellPlaneFamily(an.cell, an.hkl, an.multiplier)
      const dSeg = computeDSpacingSegment(an.cell, an.hkl, fam.primaryM, fam.planes)
      expect(dSeg).not.toBeNull()
      expect(dSeg!.length).toBeCloseTo(an.dSpacing!, 10)
      const delta = sub3(dSeg!.to, dSeg!.from)
      expect(norm3(delta)).toBeCloseTo(an.dSpacing!, 10)

      // Parallelismo esatto con G_hkl (cioè perpendicolare al piano (hkl))
      const g = gVector3D(an.cell, an.hkl)
      const cos = dot3(delta, g) / (norm3(delta) * norm3(g))
      expect(cos).toBeCloseTo(1, 10)

      const dir = analyzeDirection({ mode: 'uvw', uvwInput: [1, 1, 1], p1: [0, 0, 0], p2: [1, 1, 1], system })
      const { scene } = buildMillerScene(an, dir, { showDirections: false, nonCubicOpen: !!preset.oblique })
      const dLine = scene.segments?.find((seg) => seg.id === 'd-seg-line')
      const dLbl = scene.points?.find((p) => p.id === 'd-label')
      expect(dLine?.color).toBe(QUANTITIES.hkl.color)
      expect(dLine?.quantity).toBe('hkl')
      expect(dLbl?.color).toBe(QUANTITIES.hkl.color)
      expect(dLbl?.quantity).toBe('hkl')
    }
  })

  it('nessuna sovrapposizione proiettata delle etichette 3D per tutte le 9 righe §11 e (233) non cubico', () => {
    const cases = [
      ...MILLER_PRESETS.map((p) => ({
        intercepts: p.intercepts,
        system: (p.oblique ? 'triclinic' : 'cubic') as 'triclinic' | 'cubic',
        nonCubicOpen: !!p.oblique,
        cellParams: p.oblique ? NON_CUBIC_DEFAULTS.triclinic : NON_CUBIC_DEFAULTS.tetragonal
      })),
      { intercepts: [3, 2, 2] as const, system: 'tetragonal' as const, nonCubicOpen: true, cellParams: NON_CUBIC_DEFAULTS.tetragonal },
      { intercepts: [3, 2, 2] as const, system: 'triclinic' as const, nonCubicOpen: true, cellParams: NON_CUBIC_DEFAULTS.triclinic }
    ]
    for (const c of cases) {
      const an = analyzeMillerPlane({
        mode: 'intercepts',
        intercepts: c.intercepts,
        hklInput: [1, 1, 1],
        a: 4.0,
        system: c.system,
        cellParams: c.cellParams
      })
      const dir = analyzeDirection({ mode: 'uvw', uvwInput: [1, 1, 1], p1: [0, 0, 0], p2: [1, 1, 1], system: c.system })
      const { scene, frame } = buildMillerScene(an, dir, { showDirections: false, nonCubicOpen: c.nonCubicOpen })
      const boxes440 = projectSceneLabelBoxes(scene, frame, 440)
      const boxes360 = projectSceneLabelBoxes(scene, frame, 360)
      expect(minBoxClearance(boxes440), `440:${an.hkl.join(',')}:${c.system}`).toBeGreaterThan(0)
      expect(minBoxClearance(boxes360), `360:${an.hkl.join(',')}:${c.system}`).toBeGreaterThan(0)
    }
  })

  it('gestisce (000) / tutte intercette ∞ e [000] senza errori né NaN', () => {
    const an = analyzeMillerPlane({
      mode: 'intercepts',
      intercepts: [Infinity, Infinity, Infinity],
      hklInput: [0, 0, 0],
      a: 4.0,
      system: 'cubic',
      cellParams: NON_CUBIC_DEFAULTS.tetragonal
    })
    expect(an.valid).toBe(false)
    expect(an.dSpacing).toBeNull()
    expect(an.angleToNormalDeg).toBeNull()

    const dir = analyzeDirection({ mode: 'uvw', uvwInput: [0, 0, 0], p1: [0, 0, 0], p2: [0, 0, 0], system: 'cubic' })
    expect(dir.valid).toBe(false)

    const { scene, frame } = buildMillerScene(an, dir, { showDirections: true, nonCubicOpen: false })
    expect(scene.polygons).toHaveLength(0)
    expect(Number.isFinite(frame.radius)).toBe(true)
  })
})

describe('Vista 2 — Famiglie in 2D e controlli', () => {
  it('tutte le rette di una famiglia primitiva (10), (11), (21) contengono gli 81 punti e d₁₀ > d₁₁', () => {
    const base = { a: 2.8, ratio: 1, phiDeg: 90 }
    const f10 = analyze2DFamily(base, [1, 0])
    const f11 = analyze2DFamily(base, [1, 1])
    const f21 = analyze2DFamily(base, [2, 1])
    const f20 = analyze2DFamily(base, [2, 0])

    for (const f of [f10, f11, f21]) {
      expect(f.valid).toBe(true)
      expect(f.checkedPoints).toBe(81)
      expect(f.allPointsOnLines).toBe(true)
      expect(f.primitiveLinesContainAll).toBe(true)
    }

    // (10) ha d e densità lineare maggiori di (11)
    expect(f10.dSpacing!).toBeCloseTo(2.8, 12)
    expect(f11.dSpacing!).toBeCloseTo(2.8 / Math.SQRT2, 12)
    expect(f10.linearDensity!).toBeGreaterThan(f11.linearDensity!)

    // (20) ha d dimezzata rispetto a (10)
    expect(f20.commonFactor).toBe(2)
    expect(f20.dSpacing!).toBeCloseTo(f10.dSpacing! / 2, 12)

    // Anche in un reticolo obliquo tutti i punti giacciono sulle rette
    const obl21 = analyze2DFamily({ a: 2.6, ratio: 1.35, phiDeg: 68 }, [2, 1])
    expect(obl21.allPointsOnLines).toBe(true)
    expect(obl21.primitiveLinesContainAll).toBe(true)
  })

  it('formatSliderUnit non inserisce spazio prima di ° e lo store valida gli angoli non cubici', () => {
    expect(formatSliderUnit(90, 0, '°')).toBe('90°')
    expect(formatSliderUnit(104, 0, '°')).toBe('104°')
    expect(formatSliderUnit(4.0, 2, 'Å')).toBe('4,00\u00A0Å')

    const st = useMillerStore.getState()
    st.selectPreset('p221')
    expect(useMillerStore.getState().nonCubicOpen).toBe(true)
    expect(useMillerStore.getState().nonCubicSystem).toBe('triclinic')

    // Ritorno al cubico selezionando un preset della tabella
    useMillerStore.getState().selectPreset('p111')
    expect(useMillerStore.getState().nonCubicOpen).toBe(false)
    expect(useMillerStore.getState().intercepts).toEqual([1, 1, 1])

    // Verifica sistemi non cubici
    for (const sys of NON_CUBIC_SYSTEMS) {
      useMillerStore.getState().selectNonCubicSystem(sys)
      useMillerStore.getState().setNonCubicParam('betaDeg', 179) // bloccato nel monoclino / fuori range valido
      expect(useMillerStore.getState().cellParams.betaDeg).toBeLessThan(175)
    }
    // Ripristina stato iniziale
    useMillerStore.getState().toggleNonCubic()
    useMillerStore.getState().selectPreset('p111')
    expect(typeof SectionSlider).toBe('function')
  })

  it('tutte le formule e i testi della guida rendono in KaTeX senza errori né avvisi strict', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const texSnippets: string[] = [
      MILLER_DEFINITION_FORMULA,
      dSpacingFormula('cubic'),
      dSpacingFormula('tetragonal'),
      dSpacingFormula('orthorhombic'),
      dSpacingFormula('hexagonal'),
      dSpacingFormula('monoclinic'),
      dSpacingFormula('triclinic'),
      DIRECTION_FORMULA,
      NORMAL_ANGLE_FORMULA,
      FAMILY_2D_FORMULA
    ]
    const allTexts: string[] = [
      millerStrings.table.halvedNote,
      millerStrings.table.reducedFactorNote(3),
      millerStrings.values.verificationScaled(81, 2),
      ...millerStrings.guide.idea,
      ...millerStrings.guide.parameters,
      ...millerStrings.guide.tryThis,
      ...millerStrings.guide.details.flatMap((d) => d.paragraphs)
    ]
    for (const txt of allTexts) {
      expect(txt).not.toContain('**')
      expect(txt).not.toMatch(/\br\.\s*\d+/)
      const parts = txt.split('$')
      parts.forEach((part, idx) => {
        if (idx % 2 === 1) {
          texSnippets.push(part)
        } else {
          expect(part).not.toContain('_')
          expect(part).not.toContain('\\htmlData')
          expect(part).not.toContain('\\')
        }
      })
    }
    for (const tex of texSnippets) {
      const html = renderTex(tex, false)
      expect(html).not.toContain('katex-error')
    }
    expect(warnSpy).not.toHaveBeenCalled()
    warnSpy.mockRestore()
  })
})
