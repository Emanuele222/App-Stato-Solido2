/**
 * Test unitari per «Fattore di struttura e diffrattogramma di polvere»
 * (dispensa «Struttura cristallina» §14; esercizi E21, E24–E27, E29, E30, E32, E34).
 */
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { ANODES, dFromTwoTheta } from '../../physics/diffraction'
import { KATEX_OPTIONS } from '../../ui/katex'
import {
  CUBIC_DEFS,
  FORM_FACTOR_DEF,
  HCP_DEFS,
  HYDROGEN_FORM_FACTOR_DEF,
  MAIN_FORMULA,
  selectedPeakFormulaTex
} from './formulas'
import {
  buildActiveStructure,
  buildVista2PeakList,
  computeFormFactorToolModel,
  computePhasorModel,
  computePowderModel,
  layoutStickLabels,
  resolveFormFactors,
  type StickDrawInput
} from './model'
import { formatSliderValue } from './SectionSlider'
import { useStructureFactorStore } from './store'
import { strings as s } from './strings'

const DEG = Math.PI / 180

describe('apertura e Si (diamante, 5,431 Å, Cu Kα₁)', () => {
  it('stato iniziale dello store: Si, 5,431 Å, Cu Kα₁, estinti visibili, fattore di forma spento', () => {
    const st = useStructureFactorStore.getState()
    expect(st.view).toBe('powder')
    expect(st.presetId).toBe('si')
    expect(st.structure).toBe('diamond')
    expect(st.a).toBe(5.431)
    expect(st.lambdaId).toBe('cuKa1')
    expect(st.showExtinct).toBe(true)
    expect(st.useFormFactor).toBe(false)
    expect(st.showKbeta).toBe(false)
    expect(st.showFormFactorTool).toBe(false)
  })

  it('picchi del Si: 111 (28,44°), 220 (47,30°), 311 (56,12°), 400 (69,13°), 444 (158,63°); estinti 200 (32,96°), 222 (58,86°); 511/333 uniti', () => {
    const m = computePowderModel({
      structureKind: 'diamond',
      a: 5.431,
      c: 5.21,
      presetId: 'si',
      fRatio: 0.5,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    const byId = (hkl: string) => m.kaPeaks.find((p) => p.label === hkl)!
    expect(byId('111').twoThetaDeg).toBeCloseTo(28.44, 2)
    expect(byId('220').twoThetaDeg).toBeCloseTo(47.30, 2)
    expect(byId('311').twoThetaDeg).toBeCloseTo(56.12, 2)
    expect(byId('400').twoThetaDeg).toBeCloseTo(69.13, 2)
    expect(byId('444').twoThetaDeg).toBeCloseTo(158.63, 2)

    expect(byId('200').status).toBe('extinct')
    expect(byId('200').twoThetaDeg).toBeCloseTo(32.96, 2)
    expect(byId('222').status).toBe('extinct')
    expect(byId('222').twoThetaDeg).toBeCloseTo(58.86, 2)

    const p511 = byId('511/333')
    expect(p511).toBeDefined()
    expect(p511.n).toBe(27)
    expect(p511.multiplicity).toBe(32)
  })

  it('con riga Kβ attiva compaiono 111β (25,65°) e 220β (42,51°)', () => {
    const m = computePowderModel({
      structureKind: 'diamond',
      a: 5.431,
      c: 5.21,
      presetId: 'si',
      fRatio: 0.5,
      lambdaId: 'cuKa1',
      showKbeta: true,
      showExtinct: true,
      useFormFactor: false
    })
    const kb111 = m.peaks.find((p) => p.label === '111β')!
    const kb220 = m.peaks.find((p) => p.label === '220β')!
    expect(kb111.twoThetaDeg).toBeCloseTo(25.65, 2)
    expect(kb220.twoThetaDeg).toBeCloseTo(42.51, 2)
  })
})

describe('Al (FCC, 4,0496 Å) e Al + Mo Kα₁ fuori figura', () => {
  it('Al con Cu Kα₁: al massimo 10 picchi, sin²θ × 3 = 3:4:8:11:12 e a ricavato = 4,050 Å', () => {
    const m = computePowderModel({
      structureKind: 'fcc',
      a: 4.0496,
      c: 5.21,
      presetId: 'al',
      fRatio: 0.5,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: true
    })
    expect(m.indexingRows.length).toBe(10)
    const ref2t = [38.47, 44.72, 65.10, 78.23, 82.44, 99.08, 112.02, 116.57]
    ref2t.forEach((v, i) => expect(m.indexingRows[i].twoThetaDeg).toBeCloseTo(v, 2))
    expect(m.indexingMultiplier).toBe(3)
    expect(m.indexingScaledSeq.slice(0, 5)).toEqual([3, 4, 8, 11, 12])
    expect(m.extractedAMean!).toBeCloseTo(4.05, 3)
    expect(m.hasOutOfFigurePeaks).toBe(false)
  })

  it('Al + Mo Kα₁ con fattore di forma attivo: marca i picchi > 0,8 Å⁻¹ come outOfFigure senza alcun NaN', () => {
    const m = computePowderModel({
      structureKind: 'fcc',
      a: 4.0496,
      c: 5.21,
      presetId: 'al',
      fRatio: 0.5,
      lambdaId: 'moKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: true
    })
    expect(m.hasOutOfFigurePeaks).toBe(true)
    expect(m.outOfFigureBoundaryDeg!).toBeCloseTo(69.14, 2)
    const marked = m.kaPeaks.filter((p) => p.outOfFigure)
    expect(marked.length).toBeGreaterThan(10)
    for (const p of m.peaks) {
      expect(Number.isFinite(p.intensity)).toBe(true)
      expect(Number.isFinite(p.abs2)).toBe(true)
      expect(Number.isFinite(p.twoThetaDeg)).toBe(true)
      if (p.outOfFigure) {
        expect(p.intensity).toBe(0)
        expect(1 / (2 * p.d)).toBeGreaterThan(0.8)
      }
    }
    // Anche la vista Fasori su un picco fuori figura dell'Al non deve lanciare RangeError né produrre NaN
    const outHkl = marked[0].hkl
    const ph = computePhasorModel(m.structure, outHkl, m.ff)
    expect(ph.outOfFigureNote).toBe(true)
    expect(Number.isFinite(ph.sf.abs2)).toBe(true)
  })

  it('strumento Fattore di forma: curva Al ferma a 0,8 Å⁻¹ e H(0,5 Å⁻¹) ≈ 0,07', () => {
    const ff = computeFormFactorToolModel(4.05, ANODES.Cu.lines[0].lambda)
    expect(ff.sMaxAlFigure).toBe(0.8)
    expect(ff.alCurveS[ff.alCurveS.length - 1]).toBeCloseTo(0.8, 6)
    expect(ff.alCurveF[0]).toBe(13)
    expect(ff.alReflections.length).toBe(10)
    expect(ff.hMark05.f).toBeCloseTo(0.07, 2)
  })
})

describe('W (BCC), Mg (HCP) e binari NaCl / KCl / CsCl / CsI', () => {
  it('W (3,165 Å): primi 7 picchi con rapporti 1 : 2 : 3 : 4 : 5 : 6 : 7 (+ 400)', () => {
    const m = computePowderModel({
      structureKind: 'bcc',
      a: 3.165,
      c: 5.21,
      presetId: 'w',
      fRatio: 0.5,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    expect(m.indexingRows.length).toBe(8)
    expect(m.indexingScaledSeq.slice(0, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(m.indexingScaledSeq[7]).toBe(8)
    const expected2t = [40.27, 58.26, 73.19, 87.00, 100.64, 114.94, 131.19]
    expected2t.forEach((t, i) => expect(m.indexingRows[i].twoThetaDeg).toBeCloseTo(t, 2))
  })

  it('Mg (HCP, a = 3,21, c = 5,21 Å): d₁₀₀ = 2,780 Å, d₀₀₂ = 2,605 Å, d₁₀₁ = 2,453 Å e (001) estinto', () => {
    const m = computePowderModel({
      structureKind: 'hcp',
      a: 3.21,
      c: 5.21,
      presetId: 'mg',
      fRatio: 0.5,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    expect(m.indexingRows[0].hklLabel).toBe('(100)')
    expect(m.indexingRows[0].d).toBeCloseTo(2.780, 3)
    expect(m.indexingRows[0].twoThetaDeg).toBeCloseTo(32.17, 2)
    expect(m.indexingRows[1].hklLabel).toBe('(002)')
    expect(m.indexingRows[1].d).toBeCloseTo(2.605, 3)
    expect(m.indexingRows[1].twoThetaDeg).toBeCloseTo(34.40, 2)
    expect(m.indexingRows[2].hklLabel).toBe('(101)')
    expect(m.indexingRows[2].d).toBeCloseTo(2.453, 3)
    expect(m.indexingRows[2].twoThetaDeg).toBeCloseTo(36.61, 2)

    const p001 = m.kaPeaks.find((p) => p.label === '001')!
    expect(p001.status).toBe('extinct')
  })

  it('NaCl (5,64 Å): angoli E24 (27,37°, 31,70°, 45,45°) e confronto λ 1,54 vs 1,5406 Å', () => {
    const m = computePowderModel({
      structureKind: 'nacl',
      a: 5.64,
      c: 5.21,
      presetId: 'nacl',
      fRatio: 10 / 18,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    expect(m.indexingRows[0].twoThetaDeg).toBeCloseTo(27.37, 2)
    expect(m.indexingRows[1].twoThetaDeg).toBeCloseTo(31.70, 2)
    expect(m.indexingRows[2].twoThetaDeg).toBeCloseTo(45.45, 2)
    expect(m.indexingRows[0].status).toBe('weak')

    // Verifica numerica della nota di precisione (dispensa §14)
    expect(dFromTwoTheta(46 * DEG, 1.54) * Math.sqrt(8)).toBeCloseTo(5.574, 2)
    expect(dFromTwoTheta(45.45 * DEG, 1.5406) * Math.sqrt(8)).toBeCloseTo(5.640, 2)
  })

  it('KCl e CsI: con f_A = f_B i riflessi dispari si annullano, KCl → SC(a/2) e CsI → BCC', () => {
    const kcl = computePowderModel({
      structureKind: 'nacl',
      a: 6.29,
      c: 5.21,
      presetId: 'kcl',
      fRatio: 1,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    expect(kcl.indexingRows[0].hklLabel).toBe('(200)')
    expect(kcl.indexingScaledSeq.slice(0, 4)).toEqual([1, 2, 3, 4])
    expect(kcl.vanishedWeakCount).toBeGreaterThan(0)

    const csi = computePowderModel({
      structureKind: 'cscl',
      a: 4.0,
      c: 5.21,
      presetId: 'csi',
      fRatio: 1,
      lambdaId: 'cuKa1',
      showKbeta: false,
      showExtinct: true,
      useFormFactor: false
    })
    expect(csi.indexingRows[0].hklLabel).toBe('(110)')
    expect(csi.indexingScaledSeq.slice(0, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('CsCl con f_B/f_A = 1/3: |S₁₀₀|² = ¼ |S₁₁₀|²; zincoblenda (200) = 16(f_A − f_B)²', () => {
    const cscl = buildActiveStructure('cscl', 4.11, 5.21, 'cscl')
    const ffCscl = resolveFormFactors(cscl, 'cscl', 1 / 3, false)
    const p100 = computePhasorModel(cscl, [1, 0, 0], ffCscl)
    const p110 = computePhasorModel(cscl, [1, 1, 0], ffCscl)
    expect(p100.sf.abs2 / p110.sf.abs2).toBeCloseTo(0.25, 9)

    const zns = buildActiveStructure('zincblende', 5.41, 5.21, null)
    const ffZns = resolveFormFactors(zns, null, 0.5, false)
    const z200 = computePhasorModel(zns, [2, 0, 0], ffZns)
    const z220 = computePhasorModel(zns, [2, 2, 0], ffZns)
    const z111 = computePhasorModel(zns, [1, 1, 1], ffZns)
    expect(z200.sf.abs2).toBeCloseTo(16 * (1 - 0.5) ** 2, 9)
    expect(z220.sf.abs2).toBeCloseTo(16 * (1 + 0.5) ** 2, 9)
    expect(z111.sf.abs2).toBeCloseTo(16 * (1 + 0.25), 9)
  })
})

describe('Vista 2 Fasori: diamante (64f², 32f², 0), BCC (100)/(200) e e^{-iG·r}', () => {
  it('diamante: |S|² = 64f² (220), 32f² (111), 0 (200)', () => {
    const s = buildActiveStructure('diamond', 5.431, 5.21, 'si')
    const ff = resolveFormFactors(s, 'si', 0.5, false)
    const p220 = computePhasorModel(s, [2, 2, 0], ff)
    const p111 = computePhasorModel(s, [1, 1, 1], ff)
    const p200 = computePhasorModel(s, [2, 0, 0], ff)
    expect(p220.sf.abs2).toBeCloseTo(64, 9)
    expect(p111.sf.abs2).toBeCloseTo(32, 9)
    expect(p111.symbolicS).toContain('4f(1')
    expect(p200.sf.abs2).toBeCloseTo(0, 9)
  })

  it('BCC include (100) nella lista di Vista 2 e attiva la vista laterale (100) vs (200)', () => {
    const sBcc = buildActiveStructure('bcc', 3.165, 5.21, 'w')
    const ff = resolveFormFactors(sBcc, 'w', 0.5, false)
    const choices = buildVista2PeakList(sBcc, ANODES.Cu.lines[0].lambda, ff.spec)
    expect(choices.some((c) => c.fKey === '1,0,0' && c.isLatticeExtinction)).toBe(true)
    const ph100 = computePhasorModel(sBcc, [1, 0, 0], ff)
    expect(ph100.bccPlanesMode).toBe('100')
    expect(ph100.sf.abs2).toBeCloseTo(0, 9)
    const ph200 = computePhasorModel(sBcc, [2, 0, 0], ff)
    expect(ph200.bccPlanesMode).toBe('200')
    expect(ph200.sf.abs2).toBeCloseTo(4, 9)
  })
})

describe('layout etichette anti-collisione e qualità testi/KaTeX', () => {
  it('zero sovrapposizioni tra etichette dei picchi su Si (con estinti + Kβ) e Mg a 490 px e 660 px', () => {
    const widths = [490, 540, 660]
    for (const w of widths) {
      const frame = { x0: 22, y0: 24, x1: w - 14, y1: 260, xMin: 0, xMax: 180, yMin: 0, yMax: 100 }
      for (const preset of ['si', 'mg', 'w', 'al'] as const) {
        const struct = preset === 'si' ? 'diamond' : preset === 'mg' ? 'hcp' : preset === 'w' ? 'bcc' : 'fcc'
        const a = preset === 'si' ? 5.431 : preset === 'mg' ? 3.21 : preset === 'w' ? 3.165 : 4.0496
        const m = computePowderModel({
          structureKind: struct,
          a,
          c: 5.21,
          presetId: preset,
          fRatio: 0.5,
          lambdaId: 'cuKa1',
          showKbeta: true,
          showExtinct: true,
          useFormFactor: false
        })
        const sticks: StickDrawInput[] = m.peaks.map((p) => ({
          id: p.id,
          px: frame.x0 + (p.twoThetaDeg / 180) * (frame.x1 - frame.x0),
          pyTop: p.status === 'extinct' ? 170 : Math.max(frame.y0, frame.y1 - (p.intensity / m.maxIntensity) * 160),
          label: p.label,
          kind: p.line === 'Kb' ? 'kbeta' : p.status === 'extinct' ? 'extinct' : 'observed',
          intensity: p.intensity,
          twoThetaDeg: p.twoThetaDeg,
          selected: false,
          hovered: false
        }))
        const placed = layoutStickLabels(frame, sticks, (t) => t.length * 6.4).filter((x) => !x.skipped)
        for (let i = 0; i < placed.length; i++) {
          const aBox = placed[i].box
          expect(aBox.x0).toBeGreaterThanOrEqual(frame.x0)
          expect(aBox.x1).toBeLessThanOrEqual(frame.x1)
          expect(aBox.y0).toBeGreaterThanOrEqual(frame.y0)
          expect(aBox.y1).toBeLessThanOrEqual(frame.y1)
          for (let j = i + 1; j < placed.length; j++) {
            const bBox = placed[j].box
            const overlap = !(
              aBox.x1 + 1.5 <= bBox.x0 ||
              bBox.x1 + 1.5 <= aBox.x0 ||
              aBox.y1 + 1.5 <= bBox.y0 ||
              bBox.y1 + 1.5 <= aBox.y0
            )
            expect(overlap).toBe(false)
          }
        }
      }
    }
  })

  it('KaTeX strict senza errori/avvisi su formule e RichText; zero ref r./E24/debole/asterischi/spazio prima di °', () => {
    const strictOpts = {
      ...KATEX_OPTIONS,
      throwOnError: true,
      strict: (code: string) => (code === 'htmlExtension' ? 'ignore' : 'error')
    }
    const allTex = [
      MAIN_FORMULA,
      ...CUBIC_DEFS,
      ...HCP_DEFS,
      FORM_FACTOR_DEF,
      HYDROGEN_FORM_FACTOR_DEF,
      ...selectedPeakFormulaTex({
        hklTex: '(511/333)',
        twoThetaStr: '94,95',
        sin2Str: '0,5434',
        abs2FormulaTex: '|S_{\\mathbf{G}}|^2 = 32\\,f^2'
      })
    ]
    for (const tex of allTex) {
      expect(() => katex.renderToString(tex, strictOpts)).not.toThrow()
    }

    const texts: string[] = [
      ...s.guide.idea,
      ...s.guide.parameters,
      ...s.guide.tryThis,
      ...s.guide.details.flatMap((d) => [d.heading, ...d.paragraphs]),
      s.guide.foot,
      ...Object.values(s.presetNotes),
      s.values.weakRule,
      s.values.kclCsiRule,
      s.values.naclPrecision,
      s.powder.notToScale,
      s.powder.outOfFigureBadge,
      s.powder.formFactorAlOnlyNote,
      s.powder.extinctLegend,
      s.powder.kbetaLegend,
      s.powder.weakLegend,
      s.powder.outOfFigureLegend,
      s.powder.weakZeroedSummary,
      s.powder.noPeaks,
      s.phasors.hint,
      s.phasors.weakTag,
      s.phasors.outOfFigureNote,
      s.phasors.complexPlaneTitle,
      s.phasors.bcc100Note,
      s.phasors.bcc200Note,
      s.formFactor.figureNotice
    ]

    // Controlla anche i testi KaTeX generati in caseSummary su tutte le 8 strutture
    for (const kind of ['sc', 'bcc', 'fcc', 'diamond', 'nacl', 'cscl', 'zincblende', 'hcp'] as const) {
      const st = buildActiveStructure(kind, 4.5, 5.2, null)
      const ff = resolveFormFactors(st, null, 0.5, false)
      for (const hkl of [
        [1, 1, 1] as const,
        [2, 0, 0] as const,
        [1, 0, 0] as const,
        [1, 0, 1] as const
      ]) {
        const ph = computePhasorModel(st, hkl, ff)
        texts.push(ph.symbolicS, ph.symbolicAbs2)
        for (const row of ph.caseSummary.rows) {
          texts.push(row.condition, row.sExpr, row.abs2Expr)
          if (row.note) texts.push(row.note)
        }
        expect(() => katex.renderToString(ph.abs2Tex, strictOpts)).not.toThrow()
      }
    }

    for (const txt of texts) {
      expect(txt).not.toContain('**')
      expect(txt).not.toMatch(/\br\.\s*\d/)
      expect(txt).not.toMatch(/\bE2[0-9]\b/)
      expect(txt).not.toMatch(/\s°/)
      const pieces = txt.split('$')
      expect(pieces.length % 2).toBe(1)
      for (let i = 0; i < pieces.length; i++) {
        if (i % 2 === 0) {
          expect(pieces[i]).not.toMatch(/[_^]|\\htmlData/)
        } else {
          expect(() => katex.renderToString(pieces[i], strictOpts)).not.toThrow()
        }
      }
    }

    expect(formatSliderValue(28.44, 2, '°')).toBe('28,44°')
    expect(s.values.weakRule).not.toMatch(/\bdebole\b/i)
  })
})
