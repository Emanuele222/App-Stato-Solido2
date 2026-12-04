/**
 * Test della fisica, geometria 3D, formule KaTeX, etichette e stato per
 * «Reticolo + base: le strutture» (dispensa §10, §3, r. 735–741).
 */
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { IDEAL_C_OVER_A, IDEAL_WURTZITE_U } from '../../physics'
import { KATEX_OPTIONS } from '../../ui/katex'
import { countingFormulaTex, LATTICE_R_FORMULA, mainStructureFormula, secondaryFormulaTex } from './formulas'
import { DISPLAY_A_FALLBACK, PRESETS } from './manifest'
import {
  analyzeBravaisTest,
  analyzeInversionTest,
  buildBravaisTestScene,
  buildInversionTestScene,
  buildVista1Scene,
  coordinationNeighborsFor,
  convexHullFaces,
  projectSceneLabels2D,
  resolveStructure,
  type RecognizedStructureKind
} from './model'
import { formatSliderUnit } from './SectionSlider'
import { useStructuresStore } from './store'
import { strings } from './strings'

function resolvePreset(id: (typeof PRESETS)[number]['id']) {
  const p = PRESETS.find((x) => x.id === id)!
  return resolveStructure({
    lattice: p.lattice,
    cubicOffset: p.cubicOffset ?? 'quarter',
    hexBasis: p.hexBasis ?? 'wurtzite',
    sameSpecies: p.sameSpecies,
    aDisplay: p.a ?? DISPLAY_A_FALLBACK,
    hasRealA: p.a !== undefined,
    cOverA: p.cOverA ?? IDEAL_C_OVER_A,
    u: p.u ?? IDEAL_WURTZITE_U,
    speciesNames: p.species,
    presetId: p.id
  })
}

describe('stato di apertura e numeri della dispensa (§10)', () => {
  it('all’apertura: diamante (Si, a = 5,43 Å), cella convenzionale, conteggio attivo', () => {
    const st = useStructuresStore.getState()
    expect(st.view).toBe('build')
    expect(st.presetId).toBe('si')
    expect(st.a).toBe(5.43)
    expect(st.showCounting).toBe(true)

    const an = resolvePreset('si')
    expect(an.kind).toBe('diamond')
    expect(an.counting.drawn).toBe(18)
    expect(an.counting.total).toBe(8)
    expect(an.counting.vertex).toBe(8)
    expect(an.counting.face).toBe(6)
    expect(an.counting.interior).toBe(4)
    expect(an.counting.primitiveTotal).toBe(2)
    expect(an.coordination.count).toBe(4)
    expect(an.coordination.polyhedronNameKey).toBe('tetrahedron')
    expect(an.packingFractionValue).toBeCloseTo((Math.PI * Math.sqrt(3)) / 16, 12)
    expect(Number(an.packingFractionValue!.toFixed(2))).toBe(0.34)
    expect(an.isBravais).toBe(false)
    expect(an.inversion.has).toBe(true)
  })

  it('coordinazioni 6 / 8 / 4 / 4 / 4 e conteggi 4+4, 1+1, 8, 4+4, 2+2', () => {
    const nacl = resolvePreset('nacl')
    expect(nacl.coordination.count).toBe(6)
    expect(nacl.coordination.polyhedronNameKey).toBe('octahedron')
    expect(nacl.counting.bySpecies.map((x) => x.total)).toEqual([4, 4])

    const cscl = resolvePreset('cscl')
    expect(cscl.coordination.count).toBe(8)
    expect(cscl.coordination.polyhedronNameKey).toBe('cube')
    expect(cscl.counting.bySpecies.map((x) => x.total)).toEqual([1, 1])
    expect(cscl.isBravais).toBe(false)

    const dia = resolvePreset('si')
    expect(dia.coordination.count).toBe(4)
    expect(dia.counting.total).toBe(8)

    const zb = resolvePreset('zns')
    expect(zb.coordination.count).toBe(4)
    expect(zb.counting.bySpecies.map((x) => x.total)).toEqual([4, 4])

    const gan = resolvePreset('gan')
    expect(gan.coordination.count).toBe(4)
    expect(gan.counting.bySpecies.map((x) => x.total)).toEqual([2, 2])
  })

  it('tutti i preset della tabella §10 hanno i valori esatti della dispensa e zero a inventato per GaN', () => {
    const byId = (id: string) => PRESETS.find((p) => p.id === id)
    expect(byId('nacl')?.a).toBe(5.63)
    expect(byId('kcl')?.a).toBe(6.29)
    expect(byId('mgo')?.a).toBe(4.2)
    expect(byId('lih')?.a).toBe(4.08)
    expect(byId('kbr')?.a).toBe(6.59)
    expect(byId('cscl')?.a).toBe(4.11)
    expect(byId('cuzn')?.a).toBe(2.94)
    expect(strings.params.presets.cuzn).toContain('CuZn (ottone β)')
    expect(byId('c')?.a).toBe(3.57)
    expect(byId('si')?.a).toBe(5.43)
    expect(byId('ge')?.a).toBe(5.66)
    expect(byId('sn')?.a).toBe(6.49)
    expect(strings.params.presets.sn).toContain('Sn grigio')
    expect(byId('zns')?.a).toBe(5.41)
    expect(byId('gaas')?.a).toBe(5.65)
    expect(byId('znse')?.a).toBe(5.67)
    expect(byId('sic')?.a).toBe(4.35)
    expect(byId('gan')?.a).toBeUndefined()
    expect(byId('gan')).toMatchObject({ cOverA: 1.63, u: 0.38 })
  })

  it('raggi ionici NaCl (2,83 vs a/2 = 2,82 Å) e CsCl (3,55 vs √3a/2 = 3,56 Å), senza f', () => {
    const nacl = resolvePreset('nacl')
    expect(nacl.packingFractionValue).toBeNull()
    expect(nacl.ionicComparison?.rSum).toBe(2.83)
    expect(nacl.ionicComparison!.latticeDist).toBeCloseTo(2.82, 2)

    const cscl = resolvePreset('cscl')
    expect(cscl.packingFractionValue).toBeNull()
    expect(cscl.ionicComparison?.rSum).toBe(3.55)
    expect(Number(cscl.ionicComparison!.latticeDist.toFixed(2))).toBe(3.56)
  })

  it('wurtzite: ideale 0,612a con u = 3/8; GaN (u = 0,38) 4 = 3 + 1 a 0,6096a e 0,6194a', () => {
    const ideal = resolvePreset('wurtzite-ideal')
    expect(ideal.coordination.count).toBe(4)
    expect(ideal.coordination.isSplitShell).toBe(false)
    expect(ideal.coordination.distances[0].distanceOverA).toBeCloseTo(Math.sqrt(3 / 8), 10)
    expect(Number(ideal.coordination.distances[0].distanceOverA.toFixed(3))).toBe(0.612)

    const gan = resolvePreset('gan')
    expect(gan.hasRealA).toBe(false)
    expect(gan.coordination.count).toBe(4)
    expect(gan.coordination.isSplitShell).toBe(true)
    expect(gan.coordination.withinTolerance).toBe(true)
    expect(gan.coordination.distances.map((d) => d.count)).toEqual([3, 1])
    expect(gan.coordination.distances[0].distanceOverA).toBeCloseTo(0.6096, 4)
    expect(gan.coordination.distances[1].distanceOverA).toBeCloseTo(0.6194, 4)

    // Anche agli estremi dello slider u ∈ [0,30; 0,45] la coordinazione resta a 4 vicini tetraedrici
    for (const u of [0.3, 0.35, 0.375, 0.38, 0.42, 0.45]) {
      const custom = resolveStructure({
        lattice: 'hex',
        cubicOffset: 'quarter',
        hexBasis: 'wurtzite',
        sameSpecies: false,
        aDisplay: DISPLAY_A_FALLBACK,
        hasRealA: false,
        cOverA: IDEAL_C_OVER_A,
        u,
        speciesNames: ['A', 'B'],
        presetId: null
      })
      const neigh = coordinationNeighborsFor(custom.structure, custom.kind, 0)
      expect(neigh).toHaveLength(4)
      expect(convexHullFaces([0, 0, 0], neigh.map((v) => v.r))).toHaveLength(4)
    }
  })
})

describe('Vista 2: «È di Bravais?» e centro di inversione', () => {
  it('CsCl con atomi uguali → BCC; NaCl con atomi uguali → SC di lato a/2', () => {
    const csclDiff = resolvePreset('cscl')
    expect(csclDiff.isBravais).toBe(false)
    const brCsDiff = analyzeBravaisTest(csclDiff, 'basis', null)
    expect(brCsDiff.verdict).toBe('speciesMismatch')

    const csclSame = resolveStructure({
      lattice: 'sc',
      cubicOffset: 'half',
      hexBasis: 'wurtzite',
      sameSpecies: true,
      aDisplay: 4.11,
      hasRealA: true,
      cOverA: IDEAL_C_OVER_A,
      u: IDEAL_WURTZITE_U,
      speciesNames: ['Cs', 'Cs'],
      presetId: null
    })
    expect(csclSame.kind).toBe('bcc')
    expect(csclSame.isBravais).toBe(true)
    const brCsSame = analyzeBravaisTest(csclSame, 'basis', null)
    expect(brCsSame.verdict).toBe('match')
    expect(brCsSame.matchedTips).toBe(8)

    const naclSame = resolveStructure({
      lattice: 'fcc',
      cubicOffset: 'half',
      hexBasis: 'wurtzite',
      sameSpecies: true,
      aDisplay: 5.63,
      hasRealA: true,
      cOverA: IDEAL_C_OVER_A,
      u: IDEAL_WURTZITE_U,
      speciesNames: ['Na', 'Na'],
      presetId: null
    })
    expect(naclSame.kind).toBe('sc-half-fcc')
    expect(naclSame.isBravais).toBe(true)
    expect(naclSame.coordination.count).toBe(6)
    expect(naclSame.coordination.distances[0].distanceOverA).toBeCloseTo(0.5, 10)
    const brNaSame = analyzeBravaisTest(naclSame, 'basis', null)
    expect(brNaSame.verdict).toBe('match')
  })

  it('centro di inversione: diamante conserva le specie; zincoblenda le scambia', () => {
    const dia = resolvePreset('si')
    const invDia = analyzeInversionTest(dia)
    expect(invDia.hasInversionCenter).toBe(true)
    expect(invDia.atoms.length).toBe(8)
    expect(invDia.geometryPreserved).toBe(true)
    expect(invDia.speciesSwapped).toBe(false)

    const zb = resolvePreset('zns')
    const invZb = analyzeInversionTest(zb)
    expect(invZb.hasInversionCenter).toBe(false)
    expect(invZb.atoms.length).toBe(8)
    expect(invZb.geometryPreserved).toBe(true)
    expect(invZb.speciesSwapped).toBe(true)

    const gan = resolvePreset('gan')
    const invGan = analyzeInversionTest(gan)
    expect(invGan.hasInversionCenter).toBe(false)

    // Scene animate di Vista 2 costruibili a progress 0, 0.5 e 1
    for (const p of [0, 0.5, 1]) {
      expect(buildBravaisTestScene(dia, analyzeBravaisTest(dia, 'basis', null), p).scene.segments?.length).toBeGreaterThan(0)
      expect(buildInversionTestScene(zb, invZb, p, true).scene.spheres?.length).toBeGreaterThan(0)
    }
  })

  it('SC + ¼¼¼ resta valido e non genera poliedri degeneri', () => {
    const scq = resolveStructure({
      lattice: 'sc',
      cubicOffset: 'quarter',
      hexBasis: 'wurtzite',
      sameSpecies: true,
      aDisplay: 4,
      hasRealA: true,
      cOverA: IDEAL_C_OVER_A,
      u: IDEAL_WURTZITE_U,
      speciesNames: ['A', 'A'],
      presetId: null
    })
    expect(scq.kind).toBe('sc-quarter')
    expect(scq.coordination.count).toBe(1)
    expect(scq.coordination.polyhedronNameKey).toBe('dimer')
    const { scene } = buildVista1Scene(scq, {
      showSublattices: true,
      showCoordination: true,
      showPrimitiveCell: true,
      showCounting: true,
      pickedKey: null
    })
    // Solo prim-poly (1 poliedro), nessun coord-poly
    expect(scene.polyhedra).toHaveLength(1)
  })
})

describe('poliedri di coordinazione e non sovrapposizione etichette 3D', () => {
  it('inviluppo convesso esatto: tetraedro 4, ottaedro 8, cubo 6, cubottaedro 14', () => {
    const presets: readonly [PresetIdForHull, number][] = [
      ['si', 4],
      ['nacl', 8],
      ['cscl', 6],
      ['hcp-ideal', 14]
    ]
    for (const [id, expectedFaces] of presets) {
      const an = resolvePreset(id)
      const neigh = coordinationNeighborsFor(an.structure, an.kind, 0)
      expect(convexHullFaces([0, 0, 0], neigh.map((v) => v.r))).toHaveLength(expectedFaces)
    }
    const fcc = resolveStructure({
      lattice: 'fcc',
      cubicOffset: '000',
      hexBasis: 'wurtzite',
      sameSpecies: true,
      aDisplay: 4,
      hasRealA: true,
      cOverA: IDEAL_C_OVER_A,
      u: IDEAL_WURTZITE_U,
      speciesNames: ['A', 'A'],
      presetId: null
    })
    const fccNeigh = coordinationNeighborsFor(fcc.structure, fcc.kind, 0)
    expect(convexHullFaces([0, 0, 0], fccNeigh.map((v) => v.r))).toHaveLength(14)
  })

  it('nessuna sovrapposizione fra a₁, a₂, a₃, distanze di legame e frazioni di conteggio nelle viste chiave', () => {
    const checkNoOverlaps = (
      id: PresetIdForHull,
      opts: { showCoordination: boolean; showPrimitiveCell: boolean; showCounting: boolean },
      vps: readonly { w: number; h: number }[],
      expectDynamic = true
    ): string[] => {
      const an = resolvePreset(id)
      const { scene, frame } = buildVista1Scene(an, {
        showSublattices: true,
        pickedKey: null,
        ...opts
      })
      const hits: string[] = []
      for (const vp of vps) {
        const boxes = projectSceneLabels2D(scene, frame, vp)
        if (expectDynamic && opts.showPrimitiveCell) {
          expect(boxes.filter((b) => b.id.startsWith('vec-lbl-'))).toHaveLength(3)
        }
        if (expectDynamic && opts.showCoordination) {
          expect(boxes.filter((b) => b.id.startsWith('bond-lbl-')).length).toBeGreaterThanOrEqual(1)
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i]
            const b = boxes[j]
            const overlapX = a.x0 < b.x1 && a.x1 > b.x0
            const overlapY = a.y0 < b.y1 && a.y1 > b.y0
            if (overlapX && overlapY) {
              hits.push(`${id} (${vp.w}x${vp.h}): ${a.id}(${a.label}) vs ${b.id}(${b.label})`)
            }
          }
        }
      }
      return hits
    }

    const overlapsList: string[] = []
    // 1. Stato di apertura reale (Si, conteggio attivo, 490x380 e 660x500)
    overlapsList.push(
      ...checkNoOverlaps(
        'si',
        { showCoordination: false, showPrimitiveCell: false, showCounting: true },
        [
          { w: 490, h: 380 },
          { w: 660, h: 500 }
        ],
        false
      )
    )
    // 2. Desktop 1280x800 (viewport ~660x500): tutti i toggle attivi su tutti i 6 tipi principali
    for (const id of ['si', 'zns', 'nacl', 'cscl', 'gan', 'hcp-ideal'] as const) {
      overlapsList.push(
        ...checkNoOverlaps(id, { showCoordination: true, showPrimitiveCell: true, showCounting: true }, [{ w: 660, h: 500 }])
      )
    }
    // 3. Compatto 800x700 (viewport ~490x380): tutti i toggle attivi (NaCl con legami+primitiva; gli altri completi di 27/18/12 conteggi)
    for (const id of ['si', 'zns', 'cscl', 'gan', 'hcp-ideal'] as const) {
      overlapsList.push(
        ...checkNoOverlaps(id, { showCoordination: true, showPrimitiveCell: true, showCounting: true }, [{ w: 490, h: 380 }])
      )
    }
    overlapsList.push(
      ...checkNoOverlaps('nacl', { showCoordination: true, showPrimitiveCell: true, showCounting: false }, [{ w: 490, h: 380 }])
    )
    expect(overlapsList).toEqual([])
  })
})

type PresetIdForHull = (typeof PRESETS)[number]['id']

describe('formule KaTeX, store, igiene testi e assenza di colori esadecimali', () => {
  it('tutte le formule vive e le formule della guida compilano in KaTeX senza errori né avvisi strict', () => {
    const strictOpts = {
      ...KATEX_OPTIONS,
      throwOnError: true,
      strict: (code: string) => (code === 'htmlExtension' ? 'ignore' : 'error')
    }
    expect(() => katex.renderToString(LATTICE_R_FORMULA, strictOpts)).not.toThrow()

    const kinds: RecognizedStructureKind[] = [
      'sc',
      'bcc',
      'fcc',
      'hex',
      'hcp',
      'hcp-diff',
      'nacl',
      'sc-half-fcc',
      'cscl',
      'sc-quarter',
      'diamond',
      'zincblende',
      'wurtzite',
      'wurtzite-same'
    ]
    for (const k of kinds) {
      const lattice = k === 'sc' || k === 'bcc' || k === 'cscl' || k === 'sc-quarter' ? 'sc' : k === 'fcc' || k === 'nacl' || k === 'sc-half-fcc' || k === 'diamond' || k === 'zincblende' ? 'fcc' : 'hex'
      const cubicOffset = k === 'sc' || k === 'fcc' ? '000' : k === 'nacl' || k === 'cscl' || k === 'bcc' || k === 'sc-half-fcc' ? 'half' : 'quarter'
      const hexBasis = k === 'hex' ? 'single' : k === 'hcp' || k === 'hcp-diff' ? 'hcp' : 'wurtzite'
      const sameSpecies = k === 'sc' || k === 'bcc' || k === 'fcc' || k === 'hex' || k === 'hcp' || k === 'sc-half-fcc' || k === 'diamond' || k === 'wurtzite-same'
      const presetId = k === 'nacl' ? 'nacl' : k === 'cscl' ? 'cscl' : null
      const an = resolveStructure({
        lattice,
        cubicOffset,
        hexBasis,
        sameSpecies,
        aDisplay: k === 'nacl' ? 5.63 : k === 'cscl' ? 4.11 : 5,
        hasRealA: lattice !== 'hex',
        cOverA: IDEAL_C_OVER_A,
        u: IDEAL_WURTZITE_U,
        speciesNames: presetId === 'nacl' ? ['Na', 'Cl'] : presetId === 'cscl' ? ['Cs', 'Cl'] : ['A', 'B'],
        presetId
      })
      for (const tex of [
        mainStructureFormula(an),
        countingFormulaTex(an),
        secondaryFormulaTex(an, 'build', 'bravais'),
        secondaryFormulaTex(an, 'symmetry', 'bravais'),
        secondaryFormulaTex(an, 'symmetry', 'inversion')
      ]) {
        expect(() => katex.renderToString(tex, strictOpts), `Formula error for ${k}: ${tex}`).not.toThrow()
      }
    }

    const richStrings = [
      ...strings.guide.idea,
      ...strings.guide.parameters,
      ...strings.guide.tryThis,
      ...strings.guide.details.flatMap((d) => [d.heading, ...d.paragraphs]),
      strings.guide.foot
    ]
    for (const str of richStrings) {
      const pieces = str.split('$')
      expect(pieces.length % 2, `Unmatched $ in: ${str}`).toBe(1)
      for (let i = 1; i < pieces.length; i += 2) {
        expect(() => katex.renderToString(pieces[i], strictOpts), `KaTeX error in guide: ${pieces[i]}`).not.toThrow()
      }
      expect(str).not.toContain('**')
      expect(str).not.toMatch(/\br\.\s*\d/)
    }
  })

  it('nessuno spazio prima di ° e nessuna stringa con ** o r. nella sezione', () => {
    expect(formatSliderUnit(109.47, 2, '°')).toBe('109,47°')
    const flatTexts = [
      strings.title,
      strings.views.build,
      strings.views.symmetry,
      ...Object.values(strings.params.presets),
      ...Object.values(strings.params.presetSources),
      ...Object.values(strings.recognizedNames),
      ...Object.values(strings.recognizedSubtitles)
    ]
    for (const txt of flatTexts) {
      expect(txt).not.toContain('**')
      expect(txt).not.toMatch(/\br\.\s*\d/)
      expect(txt).not.toMatch(/\s°/)
    }
  })

  it('store: passaggi di stato coerenti (Diamante ↔ Zincoblenda, CsCl ↔ BCC, GaN ↔ Ideale)', () => {
    const store = useStructuresStore
    store.getState().selectPreset('si')
    expect(store.getState().sameSpecies).toBe(true)

    store.getState().setSameSpecies(false)
    expect(store.getState().lattice).toBe('fcc')
    expect(store.getState().cubicOffset).toBe('quarter')

    store.getState().selectStructurePill('wurtzite')
    expect(store.getState().presetId).toBe('gan')
    expect(store.getState().u).toBe(0.38)
    expect(store.getState().hasRealA).toBe(false)

    store.getState().applyUMarker('ideal')
    expect(store.getState().u).toBe(IDEAL_WURTZITE_U)
    expect(store.getState().cOverA).toBeCloseTo(IDEAL_C_OVER_A, 12)

    // Ripristina stato di apertura
    store.getState().selectPreset('si')
    store.getState().setView('build')
  })
})
