/**
 * Test dei numeri della dispensa (§7–§9) e della geometria/stato per «Reticoli cubici ed esagonale compatto».
 */
import { describe, expect, it } from 'vitest'
import { IDEAL_C_OVER_A } from '../../physics'
import { formatSliderUnit } from './SectionSlider'
import { BRAVAIS_14_DEFAULTS, BRAVAIS_14_ORDER, type StructureKind } from './manifest'
import {
  analyzeStructure,
  buildBravais14Scene,
  buildCellScene,
  buildStackAtoms,
  buildStackScene,
  fccTiltedCubeEdges,
  recognizeStacking
} from './model'
import { useCubicHcpStore } from './store'

describe('reticoli cubici ed esagonale compatto (§8–§9)', () => {
  it('frazione di impacchettamento al contatto: SC 0,52; BCC 0,68; FCC 0,74; HCP 0,74; Hex 0,60 e 0,37', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.fContact).toBeCloseTo(Math.PI / 6, 12)
    expect(Number(sc.fContact.toFixed(2))).toBe(0.52)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.fContact).toBeCloseTo((Math.sqrt(3) * Math.PI) / 8, 12)
    expect(Number(bcc.fContact.toFixed(2))).toBe(0.68)

    const fcc = analyzeStructure('fcc', 3.61, 1, 1)
    expect(fcc.fContact).toBeCloseTo((Math.SQRT2 * Math.PI) / 6, 12)
    expect(Number(fcc.fContact.toFixed(2))).toBe(0.74)

    const hcp = analyzeStructure('hcp', 3.2, IDEAL_C_OVER_A, 1)
    expect(hcp.fContact).toBeCloseTo(Math.PI / (3 * Math.SQRT2), 12)
    expect(Number(hcp.fContact.toFixed(2))).toBe(0.74)

    const hexSame = analyzeStructure('hex', 3.2, 1, 1)
    expect(hexSame.fContact).toBeCloseTo(Math.PI / (3 * Math.sqrt(3)), 12)
    expect(Number(hexSame.fContact.toFixed(2))).toBe(0.6)

    const hexIdealC = analyzeStructure('hex', 3.2, IDEAL_C_OVER_A, 1)
    expect(hexIdealC.fContact).toBeCloseTo(Math.PI / (6 * Math.SQRT2), 12)
    expect(Number(hexIdealC.fContact.toFixed(2))).toBe(0.37)

    // a metà raggio f scala come (1/2)³ = 1/8
    const fccHalf = analyzeStructure('fcc', 3.61, 1, 0.5)
    expect(fccHalf.fCurrent).toBeCloseTo(fcc.fContact / 8, 12)
  })

  it('primi e secondi vicini: SC 6/12, BCC 8/6, FCC 12/6, HCP reale 12 = 6 + 6 e Hex', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.firstShell.count).toBe(6)
    expect(sc.firstShell.distances[0].distanceOverA).toBeCloseTo(1, 9)
    expect(sc.secondShell?.count).toBe(12)
    expect(sc.secondShell?.distanceOverA).toBeCloseTo(Math.SQRT2, 9)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.firstShell.count).toBe(8)
    expect(bcc.firstShell.distances[0].distanceOverA).toBeCloseTo(Math.sqrt(3) / 2, 9)
    expect(bcc.secondShell?.count).toBe(6)
    expect(bcc.secondShell?.distanceOverA).toBeCloseTo(1, 9)

    const fcc = analyzeStructure('fcc', 3.61, 1, 1)
    expect(fcc.firstShell.count).toBe(12)
    expect(fcc.firstShell.distances[0].distanceOverA).toBeCloseTo(Math.SQRT1_2, 9)
    expect(fcc.secondShell?.count).toBe(6)
    expect(fcc.secondShell?.distanceOverA).toBeCloseTo(1, 9)

    // Esagonale semplice: c = a → 8 primi vicini (6 nel piano + 2 lungo c), 12 secondi a √2a; c = √(8/3)a → 6 e 2
    const hexSame = analyzeStructure('hex', 3, 1, 1)
    expect(hexSame.firstShell.count).toBe(8)
    expect(hexSame.firstShell.distances[0].distanceOverA).toBeCloseTo(1, 9)
    expect(hexSame.secondShell?.count).toBe(12)
    expect(hexSame.secondShell?.distanceOverA).toBeCloseTo(Math.SQRT2, 9)
    expect(hexSame.omegaOverA3).toBeCloseTo(Math.sqrt(3) / 2, 12)
    expect(hexSame.cellVolumeOverA3).toBeCloseTo((3 * Math.sqrt(3)) / 2, 12)

    const hexIdeal = analyzeStructure('hex', 3, IDEAL_C_OVER_A, 1)
    expect(hexIdeal.firstShell.count).toBe(6)
    expect(hexIdeal.firstShell.distances[0].distanceOverA).toBeCloseTo(1, 9)
    expect(hexIdeal.secondShell?.count).toBe(2)
    expect(hexIdeal.secondShell?.distanceOverA).toBeCloseTo(IDEAL_C_OVER_A, 9)
    expect(hexIdeal.omegaOverA3).toBeCloseTo(Math.SQRT2, 12)

    // HCP reale con c/a = 1,62 (Co, Mg): 12 = 6 + 6 a 0,9947a e 1,0000a
    const hcpReal = analyzeStructure('hcp', 3.2, 1.62, 1)
    expect(hcpReal.firstShell.count).toBe(12)
    expect(hcpReal.firstShell.distances).toHaveLength(2)
    expect(hcpReal.firstShell.distances[0].count).toBe(6)
    expect(hcpReal.firstShell.distances[0].distanceOverA).toBeCloseTo(0.9947, 4)
    expect(hcpReal.firstShell.distances[1].count).toBe(6)
    expect(hcpReal.firstShell.distances[1].distanceOverA).toBeCloseTo(1.0, 4)
    expect(hcpReal.secondShell?.count).toBe(6)

    // Zn (c/a = 1,86): 12 = 6 + 6
    const zn = analyzeStructure('hcp', 3.2, 1.86, 1)
    expect(zn.firstShell.count).toBe(12)
    expect(zn.firstShell.distances).toHaveLength(2)
    expect(zn.firstShell.distances[0].distanceOverA).toBeCloseTo(1.0, 4)
    expect(zn.firstShell.distances[1].distanceOverA).toBeCloseTo(1.0946, 4)
  })

  it('angoli primitivi, volumi Ω e conteggio nella cella/prisma', () => {
    const sc = analyzeStructure('sc', 3, 1, 1)
    expect(sc.primitiveAngleDeg).toBeCloseTo(90, 9)
    expect(sc.omegaOverA3).toBeCloseTo(1, 12)
    expect(sc.conventionalCounting.total).toBe(1)

    const bcc = analyzeStructure('bcc', 3, 1, 1)
    expect(bcc.primitiveAngleDeg).toBeCloseTo(109.47122, 4)
    expect(bcc.omegaOverA3).toBeCloseTo(0.5, 12)
    expect(bcc.conventionalCounting.total).toBe(2)

    const fcc = analyzeStructure('fcc', 3, 1, 1)
    expect(fcc.primitiveAngleDeg).toBeCloseTo(60, 9)
    expect(fcc.omegaOverA3).toBeCloseTo(0.25, 12)
    expect(fcc.conventionalCounting.total).toBe(4)

    const hex = analyzeStructure('hex', 3, IDEAL_C_OVER_A, 1)
    expect(hex.primitiveAngleDeg).toBeCloseTo(120, 9)
    expect(hex.omegaOverA3).toBeCloseTo(Math.SQRT2, 12)
    expect(hex.conventionalCounting.total).toBe(3)

    const hcp = analyzeStructure('hcp', 3, IDEAL_C_OVER_A, 1)
    expect(hcp.omegaOverA3).toBeCloseTo(Math.SQRT2, 12)
    expect(hcp.conventionalCounting.total).toBe(6)
    expect(hcp.isBravais).toBe(false)
  })
})

describe('buildCellScene: interruttori, rFactor = 0, pickedKey, etichette lontane dai conteggi', () => {
  it('tutti i 4 interruttori attivi separano a₁, a₂, a₃ dai pesi 1/8, 1/2, 1/6', () => {
    const kinds: readonly StructureKind[] = ['sc', 'bcc', 'fcc', 'hex', 'hcp']
    for (const kind of kinds) {
      const a = 3.2
      const an = analyzeStructure(kind, a, kind === 'hex' ? 1 : IDEAL_C_OVER_A, 1)
      const { scene } = buildCellScene(an, {
        showFirstNeighbors: true,
        showSecondNeighbors: true,
        showPrimitiveCell: true,
        showCounting: true,
        pickedKey: null
      })
      expect(scene.polyhedra).toHaveLength(1)
      expect(scene.vectors).toHaveLength(3)
      for (const v of scene.vectors ?? []) {
        expect(v.label).toBeUndefined()
      }
      const vecLabels = (scene.points ?? []).filter((p) => p.id.startsWith('vec-lbl-'))
      const countLabels = (scene.points ?? []).filter((p) => p.id.startsWith('cnt:'))
      expect(vecLabels).toHaveLength(3)
      expect(countLabels.length).toBeGreaterThan(0)
      for (const vl of vecLabels) {
        for (const cl of countLabels) {
          const dist = Math.hypot(vl.at[0] - cl.at[0], vl.at[1] - cl.at[1], vl.at[2] - cl.at[2])
          expect(dist).toBeGreaterThan(0.25 * a)
        }
      }
      expect((scene.segments ?? []).some((seg) => seg.id.startsWith('n1-'))).toBe(true)
      expect((scene.segments ?? []).some((seg) => seg.id.startsWith('n2-'))).toBe(true)
    }
  })

  it('rFactor = 0 mantiene sfere nucleo positive con fCurrent = 0', () => {
    const an = analyzeStructure('fcc', 3.61, 1, 0)
    expect(an.rCurrent).toBe(0)
    expect(an.fCurrent).toBe(0)
    const { scene } = buildCellScene(an, {
      showFirstNeighbors: false,
      showSecondNeighbors: false,
      showPrimitiveCell: false,
      showCounting: false,
      pickedKey: null
    })
    expect(scene.spheres).toHaveLength(14)
    for (const sp of scene.spheres ?? []) {
      expect(sp.radius).toBeCloseTo(0.042 * 3.61, 6)
    }
  })

  it('pickedKey sullo strato B dell’HCP usa basisIdx = 1 con 12 primi vicini sopra e sotto', () => {
    const a = 3.2
    const cOverA = 1.62
    const an = analyzeStructure('hcp', a, cOverA, 1)
    const base = buildCellScene(an, {
      showFirstNeighbors: false,
      showSecondNeighbors: false,
      showPrimitiveCell: false,
      showCounting: false,
      pickedKey: null
    })
    const bAtom = (base.scene.spheres ?? []).find((sp) => Math.abs(sp.center[2] - (a * cOverA) / 2) < 1e-4)
    expect(bAtom).toBeDefined()

    const { scene } = buildCellScene(an, {
      showFirstNeighbors: true,
      showSecondNeighbors: false,
      showPrimitiveCell: false,
      showCounting: false,
      pickedKey: bAtom!.id
    })
    const picked = (scene.spheres ?? []).find((sp) => sp.id === bAtom!.id)
    expect(picked?.highlighted).toBe(true)
    const n1 = (scene.segments ?? []).filter((seg) => seg.id.startsWith('n1-'))
    expect(n1).toHaveLength(12)
    // 3 vicini nello strato A inferiore (z = 0) e 3 nello strato A superiore (z = c)
    expect(n1.filter((seg) => Math.abs(seg.to[2]) < 1e-4)).toHaveLength(3)
    expect(n1.filter((seg) => Math.abs(seg.to[2] - a * cOverA) < 1e-4)).toHaveLength(3)
  })

  it('gli id dell’HCP restano invariati al variare di c/a', () => {
    const s1 = buildCellScene(analyzeStructure('hcp', 3.2, 1.62, 1), {
      showFirstNeighbors: true,
      showSecondNeighbors: false,
      showPrimitiveCell: true,
      showCounting: true,
      pickedKey: null
    }).scene
    const s2 = buildCellScene(analyzeStructure('hcp', 3.2, 1.86, 1), {
      showFirstNeighbors: true,
      showSecondNeighbors: false,
      showPrimitiveCell: true,
      showCounting: true,
      pickedKey: null
    }).scene
    const ids = (xs: readonly { readonly id: string }[] | undefined): string[] => (xs ?? []).map((x) => x.id).sort()
    expect(ids(s1.spheres)).toEqual(ids(s2.spheres))
    expect(ids(s1.segments)).toEqual(ids(s2.segments))
    expect(ids(s1.points)).toEqual(ids(s2.points))
  })
})

describe('impilamento ABAB / ABCABC e cubo FCC [111]', () => {
  it('riconosce HCP (ABAB), FCC (ABCABC) e sequenze miste', () => {
    expect(recognizeStacking(['A']).kind).toBe('incomplete')
    expect(recognizeStacking(['A', 'B']).kind).toBe('incomplete')
    expect(recognizeStacking(['A', 'B', 'A']).kind).toBe('hcp')
    expect(recognizeStacking(['A', 'B', 'A', 'B']).kind).toBe('hcp')
    expect(recognizeStacking(['A', 'B', 'C']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'B', 'C', 'A', 'B', 'C']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'C', 'B', 'A']).kind).toBe('fcc')
    expect(recognizeStacking(['A', 'C', 'B', 'A']).flippedBC).toBe(true)
    expect(recognizeStacking(['A', 'B', 'A', 'C']).kind).toBe('mixed')
  })

  it('tutti i 14 atomi del cubo convenzionale FCC lungo [111] coincidono con gli strati ABCA e ACBA', () => {
    const a = 3.2
    for (const [seq, flipped] of [
      [['A', 'B', 'C', 'A'] as const, false],
      [['A', 'C', 'B', 'A'] as const, true]
    ] as const) {
      const atoms = buildStackAtoms(seq, a, IDEAL_C_OVER_A)
      const cube = fccTiltedCubeEdges(a, 0, flipped)
      expect(cube.atomPositions).toHaveLength(14)
      for (const p of cube.atomPositions) {
        const minDist = Math.min(...atoms.map((at) => Math.hypot(at.center[0] - p[0], at.center[1] - p[1], at.center[2] - p[2])))
        expect(minDist).toBeLessThan(1e-9)
      }
    }
  })

  it('buildStackScene costruisce prisma HCP, cubo FCC + freccia [111] sopra gli strati e inquadratura ampia', () => {
    const a = 3.2
    const abab = buildStackScene(['A', 'B', 'A', 'B'], a, IDEAL_C_OVER_A)
    expect(abab.recognition.kind).toBe('hcp')
    expect((abab.scene.segments ?? []).filter((s) => s.id.startsWith('hcp-prism-'))).toHaveLength(18)
    expect(abab.scene.vectors ?? []).toHaveLength(0)

    const abc = buildStackScene(['A', 'B', 'C'], a, IDEAL_C_OVER_A)
    expect(abc.recognition.kind).toBe('fcc')
    expect((abc.scene.spheres ?? []).some((s) => s.id === 'fcc-top-ghost')).toBe(true)

    const abcabc = buildStackScene(['A', 'B', 'C', 'A', 'B', 'C'], a, IDEAL_C_OVER_A)
    expect(abcabc.recognition.kind).toBe('fcc')
    expect((abcabc.scene.segments ?? []).filter((s) => s.id.startsWith('fcc-cube-e-'))).toHaveLength(12)
    expect((abcabc.scene.spheres ?? []).some((s) => s.id === 'fcc-top-ghost')).toBe(false)
    const vec111 = (abcabc.scene.vectors ?? []).find((v) => v.id === 'fcc-diag-111')
    expect(vec111?.label).toBe('[111]')
    const topSphereZ = Math.max(...(abcabc.scene.spheres ?? []).map((s) => s.center[2] + s.radius))
    expect(vec111!.to[2]).toBeGreaterThan(topSphereZ)

    for (const { scene, frame } of [abab, abcabc]) {
      for (const sp of scene.spheres ?? []) {
        const d = Math.hypot(sp.center[0] - frame.center[0], sp.center[1] - frame.center[1], sp.center[2] - frame.center[2]) + sp.radius
        expect(d).toBeLessThanOrEqual(frame.radius * 1.12)
      }
    }
  })
})

describe('stato store e SectionSlider', () => {
  it('setStackPreset azzera presetId stantio (Zn, hex-ca) e ripristina c/a ideale', () => {
    const store = useCubicHcpStore.getState()
    store.selectPreset('zn')
    expect(useCubicHcpStore.getState().cOverA).toBe(1.86)
    expect(useCubicHcpStore.getState().presetId).toBe('zn')

    useCubicHcpStore.getState().setStackPreset('fcc')
    expect(useCubicHcpStore.getState().layers).toEqual(['A', 'B', 'C', 'A', 'B', 'C'])
    expect(useCubicHcpStore.getState().cOverA).toBeCloseTo(IDEAL_C_OVER_A, 12)
    expect(useCubicHcpStore.getState().presetId).toBeNull()

    useCubicHcpStore.getState().selectPreset('hex-ca')
    expect(useCubicHcpStore.getState().cOverA).toBe(1)
    useCubicHcpStore.getState().setStackPreset('hcp')
    expect(useCubicHcpStore.getState().layers).toEqual(['A', 'B', 'A', 'B'])
    expect(useCubicHcpStore.getState().cOverA).toBeCloseTo(IDEAL_C_OVER_A, 12)
    expect(useCubicHcpStore.getState().presetId).toBeNull()

    // ripristina lo stato iniziale per pulizia
    useCubicHcpStore.getState().selectPreset('cu')
    useCubicHcpStore.getState().setView('cell')
  })

  it('formatSliderUnit non inserisce spazi prima di °', () => {
    expect(formatSliderUnit(72, 0, '°')).toBe('72°')
    expect(formatSliderUnit(108, 0, '°')).toBe('108°')
    expect(formatSliderUnit(3.61, 2, 'Å')).toBe('3,61\u00A0Å')
  })
})

describe('galleria dei 14 reticoli di Bravais (§7)', () => {
  it('tutti i 14 reticoli costruiscono una cella valida con molteplicità e volumi esatti', () => {
    const expectedPoints: Record<string, number> = { P: 1, R: 1, I: 2, C: 2, F: 4 }
    for (const entry of BRAVAIS_14_ORDER) {
      const res = buildBravais14Scene(entry.system, entry.centering, 3.2, BRAVAIS_14_DEFAULTS[entry.system], true)
      expect(res.valid).toBe(true)
      expect(res.pointsPerCell).toBe(expectedPoints[entry.centering])
      expect(res.cellVolumeOverA3).toBeCloseTo(res.omegaOverA3 * res.pointsPerCell, 10)
    }

    const tetI = buildBravais14Scene('tetragonal', 'I', 3.2, { ...BRAVAIS_14_DEFAULTS.tetragonal, cRatio: 1.5 }, false)
    expect(tetI.cellVolumeOverA3).toBeCloseTo(1.5, 10)
    expect(tetI.omegaOverA3).toBeCloseTo(0.75, 10)

    const orthoF = buildBravais14Scene('orthorhombic', 'F', 3.2, { ...BRAVAIS_14_DEFAULTS.orthorhombic, bRatio: 1.2, cRatio: 1.5 }, false)
    expect(orthoF.cellVolumeOverA3).toBeCloseTo(1.8, 10)
    expect(orthoF.omegaOverA3).toBeCloseTo(0.45, 10)

    const monoC = buildBravais14Scene('monoclinic', 'C', 3.2, { ...BRAVAIS_14_DEFAULTS.monoclinic, bRatio: 1.2, cRatio: 1.4, betaDeg: 108 }, false)
    expect(monoC.cellVolumeOverA3).toBeCloseTo(1.2 * 1.4 * Math.sin((108 * Math.PI) / 180), 10)
    expect(monoC.omegaOverA3).toBeCloseTo(monoC.cellVolumeOverA3 / 2, 10)
  })

  it('angoli non validi restituiscono valid = false senza errori', () => {
    const invalid = buildBravais14Scene('triclinic', 'P', 3.2, {
      bRatio: 1.2,
      cRatio: 1.4,
      alphaDeg: 130,
      betaDeg: 130,
      gammaDeg: 130
    }, true)
    expect(invalid.valid).toBe(false)
    expect(invalid.scene).toEqual({})
  })
})
