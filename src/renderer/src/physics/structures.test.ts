import { describe, expect, it } from 'vitest'
import { CRYSTALS_3D, crystalBasisTau2 } from './phonon3d'
import { cellVolume3D, dSpacing3D, norm3, scLattice, sub3, toFractional3D, type Vec3 } from './lattice'
import {
  COORDINATION_TOLERANCE,
  IDEAL_C_OVER_A,
  IDEAL_WURTZITE_U,
  LATTICE_PRESETS,
  STRUCTURE_IDS,
  atomPositions,
  atomsInConventionalCell,
  atomsInHexagonalPrism,
  atomsInSphere,
  buildStructure,
  contactRadius,
  coordinationNumber,
  coordinationShell,
  coordinationShells,
  dSpacingCubic,
  dSpacingHexagonal,
  dSpacingOrthogonal,
  directionFromPoints,
  directionPlaneNormalAngle,
  familyMembers,
  familyMultiplicity,
  hasInversionCenter,
  honeycombStructure,
  isBravaisStructure,
  isBravaisStructure2D,
  millerFromIntercepts,
  nacl2DStructure,
  packingFraction,
  reduceToIntegers,
  squareWithCenterStructure,
  toFraction,
  wurtziteBondLengths
} from './structures'

const DEG = Math.PI / 180

describe('structures — costruzione (tabella r. 1197–1216)', () => {
  it('ogni struttura si costruisce, con base coerente fra cella primitiva e convenzionale', () => {
    for (const id of STRUCTURE_IDS) {
      const s = buildStructure(id, 4)
      const nCell = s.cellBasis.length
      const ratio = cellVolume3D(s.cell) / cellVolume3D(s.lattice)
      expect(nCell).toBeCloseTo(s.basis.length * ratio, 9)
    }
    expect(() => buildStructure('fcc', 0)).toThrow(RangeError)
  })

  it('diamante: vettori primitivi del riquadro r. 1119–1131 e B₂ in a/4(1,1,1)', () => {
    const a = CRYSTALS_3D.diamond.a
    const s = buildStructure('diamond', a)
    expect(s.lattice.a1).toEqual([0, a / 2, a / 2])
    const r = atomPositions(s)
    r[1].forEach((x) => expect(x).toBeCloseTo(a / 4, 12))
    // riscontro con phonon3d.ts (stessa a = 3,57 Å di CRYSTALS_3D): τ₂ = a/4(1,1,1)
    const tau = crystalBasisTau2('diamond') as Vec3
    r[1].forEach((x, i) => expect(x).toBeCloseTo(tau[i], 12))
  })

  it("NaCl: il Cl in ½½½ della cella primitiva equivale al τ₂ = (a/2, 0, 0) di phonon3d.ts a meno di un vettore FCC", () => {
    const a = CRYSTALS_3D.pbte.a
    const s = buildStructure('nacl', a)
    const tau = crystalBasisTau2('pbte') as Vec3
    const diff = toFractional3D(s.lattice, sub3(atomPositions(s)[1], tau))
    diff.forEach((x) => expect(x - Math.round(x)).toBeCloseTo(0, 12))
  })

  it('HCP e wurtzite: posizioni ⅔⅓½ e 00u con l’eq. hex (r. 931–936, 1146–1150)', () => {
    const s = buildStructure('hcp', 3.21, { c: 5.21 })
    expect(s.c).toBe(5.21)
    const w = buildStructure('wurtzite', 3.19, { cOverA: 1.63, u: 0.38 })
    expect(w.u).toBe(0.38)
    expect(w.c).toBeCloseTo(3.19 * 1.63, 12)
    expect(w.basis.map((b) => b.species)).toEqual(['Ga', 'Ga', 'N', 'N'])
    expect(buildStructure('hcp', 1).c).toBeCloseTo(IDEAL_C_OVER_A, 12)
  })

  it('c/a ideale = √(8/3) ≃ 1,633 (r. 951) e u ideale = 3/8 (r. 1153)', () => {
    expect(IDEAL_C_OVER_A).toBeCloseTo(1.633, 3)
    expect(IDEAL_WURTZITE_U).toBe(0.375)
  })

  it('preset: valori delle tabelle (Cu 3,61 r. 875; NaCl 5,63 r. 1023; CsCl 4,11 r. 1055; Si 5,43 r. 1104; GaAs 5,65 r. 1115; Mg E26)', () => {
    const find = (m: string) => LATTICE_PRESETS.find((p) => p.material === m)
    expect(find('Cu')?.a).toBe(3.61)
    expect(find('Cu')?.structure).toBe('fcc')
    expect(find('Fe')?.structure).toBe('bcc')
    expect(find('NaCl')?.a).toBe(5.63)
    expect(find('CsCl')?.a).toBe(4.11)
    expect(find('Si')?.a).toBe(5.43)
    expect(find('GaAs')?.a).toBe(5.65)
    expect(find('Mg')).toMatchObject({ a: 3.21, c: 5.21, structure: 'hcp' })
    expect(find('Zn')?.cOverA).toBe(1.86)
    for (const m of ['Co', 'Ti', 'Be', 'Zn', 'GaN']) expect(find(m)?.a).toBeUndefined()
    expect(find('Sn grigio')?.a).toBe(6.49)
    expect(find('CuZn (ottone β)')?.a).toBe(2.94)
    expect(find('Ne')?.note).toBe('a 4,2 K')
    expect(find('Xe')?.note).toBe('a 58 K')
    expect(find('Cs')?.note).toBe('a 78 K')
    expect(find('Rb')?.note).toBe('a 5 K')
    expect(find('Cu')?.note).toBeUndefined()
    expect(find('GaN')).toMatchObject({ cOverA: 1.63, u: 0.38 })
    // ogni preset si costruisce
    for (const p of LATTICE_PRESETS) {
      const s = buildStructure(p.structure, p.a ?? 3, { c: p.c, cOverA: p.cOverA, u: p.u, species: p.species })
      expect(s.basis.length).toBeGreaterThan(0)
    }
  })
})

describe('structures — atomi contati nella cella', () => {
  it('cubo: SC 1, BCC 2, FCC 4 (r. 801–813); NaCl 4 + 4 (r. 1001–1006); CsCl 1 + 1', () => {
    expect(atomsInConventionalCell(buildStructure('sc', 1)).total).toBeCloseTo(1, 10)
    expect(atomsInConventionalCell(buildStructure('bcc', 1)).total).toBeCloseTo(2, 10)
    expect(atomsInConventionalCell(buildStructure('fcc', 1)).total).toBeCloseTo(4, 10)
    const nacl = atomsInConventionalCell(buildStructure('nacl', 5.63))
    expect(nacl.bySpecies.Na).toBeCloseTo(4, 10)
    expect(nacl.bySpecies.Cl).toBeCloseTo(4, 10)
    const cscl = atomsInConventionalCell(buildStructure('cscl', 4.11))
    expect(cscl.bySpecies.Cs).toBeCloseTo(1, 10)
    expect(cscl.bySpecies.Cl).toBeCloseTo(1, 10)
  })

  it('diamante: 18 atomi disegnati, 8 contati (8×⅛ + 6×½ + 4, r. 1088–1092)', () => {
    const c = atomsInConventionalCell(buildStructure('diamond', 3.57))
    expect(c.drawn).toBe(18)
    expect(c.total).toBeCloseTo(8, 10)
    expect(c.atoms.filter((x) => x.position === 'interior').length).toBe(4)
  })

  it('cella convenzionale con i pesi «di cella»: nel prisma rombico della HCP vertici ⅛, 8×⅛ + 1 = 2', () => {
    const c = atomsInConventionalCell(buildStructure('hcp', 3.21, { c: 5.21 }))
    expect(c.total).toBeCloseTo(2, 10)
    c.atoms.filter((x) => x.position === 'vertex').forEach((x) => expect(x.weight).toBe(0.125))
    expect(c.atoms.filter((x) => x.position === 'vertex').length).toBe(8)
    const fcc = atomsInConventionalCell(buildStructure('fcc', 1))
    expect(fcc.atoms.filter((x) => x.position === 'face').every((x) => x.weight === 0.5)).toBe(true)
  })

  it('prisma esagonale: esagonale semplice 3, HCP 6 (r. 902–907, E8 r. 3326–3329)', () => {
    expect(atomsInHexagonalPrism(buildStructure('hex', 1, { cOverA: 1.6 })).total).toBeCloseTo(3, 10)
    expect(atomsInHexagonalPrism(buildStructure('hcp', 1)).total).toBeCloseTo(6, 10)
    expect(() => atomsInHexagonalPrism(buildStructure('fcc', 1))).toThrow(RangeError)
  })

  it('atomsInSphere conta i 13 atomi FCC entro a/√2 (origine + 12 vicini)', () => {
    expect(atomsInSphere(buildStructure('fcc', 1), (1 / Math.SQRT2) * 1.0001).length).toBe(13)
  })
})

describe('structures — coordinazione e impacchettamento (r. 815–870, 946–963, 1093–1102)', () => {
  it('coordinazione: SC 6, BCC 8, FCC 12, HCP 12, diamante 4, NaCl 6, CsCl 8, zincoblenda 4, wurtzite 4', () => {
    expect(coordinationNumber(buildStructure('sc', 1))).toBe(6)
    expect(coordinationNumber(buildStructure('bcc', 1))).toBe(8)
    expect(coordinationNumber(buildStructure('fcc', 1))).toBe(12)
    expect(coordinationNumber(buildStructure('hcp', 1))).toBe(12)
    expect(coordinationNumber(buildStructure('hcp', 1), 1)).toBe(12)
    expect(coordinationNumber(buildStructure('diamond', 1))).toBe(4)
    expect(coordinationNumber(buildStructure('nacl', 1))).toBe(6)
    expect(coordinationNumber(buildStructure('cscl', 1))).toBe(8)
    expect(coordinationNumber(buildStructure('zincblende', 1))).toBe(4)
    expect(coordinationNumber(buildStructure('wurtzite', 1))).toBe(4)
    expect(coordinationNumber(buildStructure('wurtzite', 1), 2)).toBe(4)
  })

  it('HCP e wurtzite reali (preset): 12 e 4 primi vicini come nella dispensa (r. 927–929, 1140, tabella r. 1210–1211)', () => {
    const preset = (m: string) => {
      const p = LATTICE_PRESETS.find((x) => x.material === m)!
      return buildStructure(p.structure, p.a ?? 1, { c: p.c, cOverA: p.cOverA, u: p.u, species: p.species })
    }
    expect(COORDINATION_TOLERANCE).toBe(0.1)
    for (const m of ['Mg', 'Co', 'Ti', 'Be', 'Zn']) {
      expect(coordinationNumber(preset(m))).toBe(12)
      expect(coordinationNumber(preset(m), 1)).toBe(12)
    }
    expect(coordinationNumber(preset('GaN'))).toBe(4)
    expect(coordinationNumber(preset('GaN'), 2)).toBe(4)
    // con la tolleranza stretta i gusci si separano: 6 + 6 e 3 + 1
    expect(coordinationNumber(preset('Mg'), 0, 1e-7)).toBe(6)
    expect(coordinationNumber(preset('GaN'), 0, 1e-7)).toBe(3)
    // Mg (a 3,21, c 5,21): 6 a √(1/3 + c²/4a²)·a = 0,9959a e 6 a a
    const mg = coordinationShell(preset('Mg'))
    const cOverA = 5.21 / 3.21
    expect(mg.distances.map((x) => x.count)).toEqual([6, 6])
    expect(mg.distances[0].distance / 3.21).toBeCloseTo(Math.sqrt(1 / 3 + cOverA ** 2 / 4), 10)
    expect(mg.distances[1].distance / 3.21).toBeCloseTo(1, 10)
    // con c/a = 1,62 (r. 953) la distanza fuori piano è 0,9947a
    const mg162 = coordinationShell(buildStructure('hcp', 1, { cOverA: 1.62 }))
    expect(mg162.minDistance).toBeCloseTo(0.9947, 4)
    // Zn (c/a 1,86): 6 a a e 6 a 1,0946a
    const zn = coordinationShell(preset('Zn'))
    expect(zn.distances.map((x) => x.count)).toEqual([6, 6])
    expect(zn.minDistance).toBeCloseTo(1, 10)
    expect(zn.maxDistance).toBeCloseTo(1.0946, 4)
    // GaN (c/a 1,63, u 0,38): 3 a 0,6096a e 1 a 0,6194a (u·c)
    const gan = coordinationShell(preset('GaN'))
    expect(gan.distances.map((x) => x.count)).toEqual([3, 1])
    expect(gan.distances[0].distance).toBeCloseTo(0.6096, 4)
    expect(gan.distances[1].distance).toBeCloseTo(0.6194, 4)
    expect(gan.neighbors.every((n) => n.species === 'N')).toBe(true)
    // la tolleranza non fonde i secondi vicini del BCC (a contro 0,866a) né l'asse dell'esagonale semplice
    expect(coordinationNumber(buildStructure('bcc', 1))).toBe(8)
    expect(coordinationNumber(buildStructure('hex', 1))).toBe(6)
    expect(() => coordinationShell(preset('Mg'), 0, -1)).toThrow(RangeError)
  })

  it('NaCl: i 6 primi vicini del Na sono Cl a a/2; i secondi 12 Na a a/√2', () => {
    const sh = coordinationShells(buildStructure('nacl', 2), 0, 2)
    expect(sh[0].distance).toBeCloseTo(1, 12)
    expect(sh[0].vectors.every((v) => v.species === 'Cl')).toBe(true)
    expect(sh[1].count).toBe(12)
    expect(sh[1].vectors.every((v) => v.species === 'Na')).toBe(true)
  })

  it('raggio di contatto: diamante √3a/8 (r. 1100); FCC a/(2√2)', () => {
    expect(contactRadius(buildStructure('diamond', 1))).toBeCloseTo(Math.sqrt(3) / 8, 12)
    expect(contactRadius(buildStructure('fcc', 1))).toBeCloseTo(1 / (2 * Math.SQRT2), 12)
  })

  it('f: SC 0,52, BCC 0,68, FCC 0,74, HCP ideale 0,74, diamante 0,34 (r. 840–846, 1102, 3051)', () => {
    expect(packingFraction(buildStructure('sc', 1))).toBeCloseTo(0.52, 2)
    expect(packingFraction(buildStructure('bcc', 1))).toBeCloseTo(0.68, 2)
    expect(packingFraction(buildStructure('fcc', 1))).toBeCloseTo(0.74, 2)
    expect(packingFraction(buildStructure('hcp', 1))).toBeCloseTo(0.74, 2)
    expect(packingFraction(buildStructure('diamond', 1))).toBeCloseTo(0.34, 2)
    // valori esatti
    expect(packingFraction(buildStructure('sc', 1))).toBeCloseTo(Math.PI / 6, 12)
    expect(packingFraction(buildStructure('fcc', 1))).toBeCloseTo(Math.PI / (3 * Math.SQRT2), 12)
    expect(packingFraction(buildStructure('hcp', 1))).toBeCloseTo(packingFraction(buildStructure('fcc', 1)), 12)
  })

  it('esagonale semplice: 0,37 con c = √(8/3)a, 0,60 con c = a (r. 961–963)', () => {
    expect(packingFraction(buildStructure('hex', 1))).toBeCloseTo(0.37, 2)
    expect(packingFraction(buildStructure('hex', 1, { c: 1 }))).toBeCloseTo(0.6, 2)
    expect(packingFraction(buildStructure('hex', 1, { c: 1 }))).toBeCloseTo(Math.PI / (3 * Math.sqrt(3)), 12)
  })

  it('wurtzite ideale: quattro legami uguali √(3/8)a ≃ 0,612a (r. 1153–1156, E35 r. 3512–3516)', () => {
    const a = 3.19
    const b = wurtziteBondLengths(a, IDEAL_C_OVER_A * a, IDEAL_WURTZITE_U)
    expect(b.axial / a).toBeCloseTo(0.612, 3)
    expect(b.oblique).toBeCloseTo(b.axial, 12)
    // con la struttura costruita: 4 primi vicini alla stessa distanza
    const sh = coordinationShells(buildStructure('wurtzite', a), 0, 1)
    expect(sh[0].count).toBe(4)
    expect(sh[0].distance).toBeCloseTo(Math.sqrt(3 / 8) * a, 10)
    // GaN reale (u = 0,38, c/a = 1,63): il legame assiale è più lungo
    const g = wurtziteBondLengths(1, 1.63, 0.38)
    expect(g.axial).toBeGreaterThan(g.oblique)
  })
})

describe('structures — simmetrie (r. 312–349, 735–741, 938–944, 1068–1075)', () => {
  it('di Bravais: SC/BCC/FCC sì; HCP, diamante, NaCl, CsCl no; CsCl con atomi uguali sì (è il BCC)', () => {
    expect(isBravaisStructure(buildStructure('fcc', 1)).isBravais).toBe(true)
    expect(isBravaisStructure(buildStructure('hcp', 1)).isBravais).toBe(false)
    expect(isBravaisStructure(buildStructure('diamond', 1)).isBravais).toBe(false)
    expect(isBravaisStructure(buildStructure('nacl', 1)).isBravais).toBe(false)
    expect(isBravaisStructure(buildStructure('cscl', 1)).isBravais).toBe(false)
    const same = isBravaisStructure(buildStructure('cscl', 1, { species: ['X', 'X'] }))
    expect(same.isBravais).toBe(true)
    expect(same.equivalentToFirst).toEqual([true, true])
  })

  it('2D: nido d’ape no, «NaCl» 2D no, quadrato centrato con atomi uguali sì, con atomi diversi no', () => {
    expect(isBravaisStructure2D(honeycombStructure(1)).isBravais).toBe(false)
    expect(isBravaisStructure2D(nacl2DStructure(1)).isBravais).toBe(false)
    expect(isBravaisStructure2D(squareWithCenterStructure(1, true)).isBravais).toBe(true)
    expect(isBravaisStructure2D(squareWithCenterStructure(1, false)).isBravais).toBe(false)
    // nido d'ape: A e B a distanza a/√3 (r. 326–333)
    const h = honeycombStructure(2)
    const b = h.basis[1].frac
    const rB = [b[0] * h.lattice.a1[0] + b[1] * h.lattice.a2[0], b[0] * h.lattice.a1[1] + b[1] * h.lattice.a2[1]]
    expect(Math.hypot(rB[0], rB[1])).toBeCloseTo(2 / Math.sqrt(3), 12)
    // NaCl 2D: il Cl sta in (d, 0)
    const n = nacl2DStructure(1.5)
    const f = n.basis[1].frac
    expect(f[0] * n.lattice.a1[0] + f[1] * n.lattice.a2[0]).toBeCloseTo(1.5, 12)
    expect(f[0] * n.lattice.a1[1] + f[1] * n.lattice.a2[1]).toBeCloseTo(0, 12)
  })

  it('centro di inversione: diamante sì a metà legame (a/8)(1,1,1), zincoblenda no; FCC e NaCl sì', () => {
    const a = CRYSTALS_3D.diamond.a
    const d = hasInversionCenter(buildStructure('diamond', a))
    expect(d.has).toBe(true)
    const c = d.center as Vec3
    // il centro è a metà di un legame: a distanza √3a/8 da un atomo del sottoreticolo A
    expect(Math.min(...atomsInSphere(buildStructure('diamond', a), 2 * a, c).map((x) => norm3(sub3(x.r, c))))).toBeCloseTo(
      (Math.sqrt(3) * a) / 8,
      10
    )
    expect(hasInversionCenter(buildStructure('zincblende', a)).has).toBe(false)
    expect(hasInversionCenter(buildStructure('wurtzite', a)).has).toBe(false)
    expect(hasInversionCenter(buildStructure('fcc', a)).has).toBe(true)
    expect(hasInversionCenter(buildStructure('nacl', a)).has).toBe(true)
    expect(hasInversionCenter(buildStructure('hcp', a)).has).toBe(true)
  })
})

describe('structures — indici di Miller (§11, tabella r. 1286–1306)', () => {
  it('frazioni e riduzione a interi', () => {
    expect(toFraction(0.5)).toEqual({ num: 1, den: 2 })
    expect(toFraction(-2 / 3)).toEqual({ num: -2, den: 3 })
    expect(reduceToIntegers([1, 0.5, 0])).toEqual([2, 1, 0])
    expect(reduceToIntegers([2, 4, -6])).toEqual([1, 2, -3])
    expect(() => reduceToIntegers([0, 0, 0])).toThrow(RangeError)
  })

  it('le nove righe della tabella r. 1294–1303 ed E9 (r. 3332)', () => {
    const I = Infinity
    const cases: [[number, number, number], Vec3][] = [
      [[1, I, I], [1, 0, 0]],
      [[1, 1, I], [1, 1, 0]],
      [[1, 1, 1], [1, 1, 1]],
      [[0.5, I, I], [2, 0, 0]],
      [[0.5, 1, I], [2, 1, 0]],
      [[1, I, 0.5], [1, 0, 2]],
      [[-1, I, 0.5], [-1, 0, 2]],
      [[3, 2, 2], [2, 3, 3]],
      [[0.5, 0.5, 1], [2, 2, 1]],
      [[2, 3, I], [3, 2, 0]]
    ]
    for (const [ic, hkl] of cases) expect(millerFromIntercepts(ic).hkl).toEqual(hkl)
    expect(millerFromIntercepts([3, 2, 2]).multiplier).toBe(6) // «×6»
    expect(millerFromIntercepts([0.5, I, I]).multiplier).toBe(1) // nessuna operazione
    expect(() => millerFromIntercepts([0, 1, 1])).toThrow(RangeError)
    // intercette lette come frazioni con denominatore ≤ maxDen: 0,333 → ⅓ con 12
    expect(millerFromIntercepts([0.333, 1, I], 12).hkl).toEqual([3, 1, 0])
    expect(millerFromIntercepts([0.333, 1, I]).hkl).toEqual([1000, 333, 0])
  })

  it('(200) ha spaziatura metà di (100) (r. 1338–1340)', () => {
    const cell = scLattice(4)
    expect(dSpacing3D(cell, millerFromIntercepts([0.5, Infinity, Infinity]).hkl)).toBeCloseTo(2, 12)
    expect(dSpacing3D(cell, millerFromIntercepts([1, Infinity, Infinity]).hkl)).toBeCloseTo(4, 12)
  })

  it('direzioni: (1,½,0) → [210], (½,½,1) → [112], E10: da 0½1 a 100 → [2 1̄ 2̄] (r. 1237–1243, 3336)', () => {
    expect(directionFromPoints([0, 0, 0], [1, 0.5, 0])).toEqual([2, 1, 0])
    expect(directionFromPoints([0, 0, 0], [0.5, 0.5, 1])).toEqual([1, 1, 2])
    expect(directionFromPoints([0, 0.5, 1], [1, 0, 0])).toEqual([2, -1, -2])
  })

  it('famiglie cubiche: ⟨100⟩ 6, ⟨110⟩ 12, ⟨111⟩ 8 (r. 1244–1247, E11); {123} 48', () => {
    expect(familyMultiplicity('cubic', [1, 0, 0])).toBe(6)
    expect(familyMultiplicity('cubic', [1, 1, 0])).toBe(12)
    expect(familyMultiplicity('cubic', [1, 1, 1])).toBe(8)
    expect(familyMultiplicity('cubic', [1, 2, 3])).toBe(48)
    expect(familyMembers('cubic', [1, 1, 1])).toContainEqual([-1, 1, 1])
  })

  it('famiglie esagonali e altre: {100} 6, {002} 2, {101} 12, {110} 6; tetragonale {100} 4; ortorombico {100} 2', () => {
    expect(familyMultiplicity('hexagonal', [1, 0, 0])).toBe(6)
    expect(familyMultiplicity('hexagonal', [0, 0, 2])).toBe(2)
    expect(familyMultiplicity('hexagonal', [1, 0, 1])).toBe(12)
    expect(familyMultiplicity('hexagonal', [1, 1, 0])).toBe(6)
    expect(familyMultiplicity('tetragonal', [1, 0, 0])).toBe(4)
    expect(familyMultiplicity('orthorhombic', [1, 0, 0])).toBe(2)
  })

  it('formule di d_hkl coerenti con 2π/|G| (r. 1664–1666, tabella r. 2809–2820)', () => {
    const a = 3.21
    const c = 5.21
    const hex = buildStructure('hcp', a, { c })
    for (const hkl of [
      [1, 0, 0],
      [0, 0, 2],
      [1, 0, 1],
      [1, 1, 0],
      [2, -1, 3]
    ] as Vec3[]) {
      expect(dSpacingHexagonal(a, c, hkl)).toBeCloseTo(dSpacing3D(hex.cell, hkl), 12)
    }
    // E26: d₁₀₀ = (√3/2)a ≃ 2,780, d₀₀₂ = c/2 ≃ 2,605, d₁₀₁ ≃ 2,453 Å (r. 3432–3436)
    expect(dSpacingHexagonal(a, c, [1, 0, 0])).toBeCloseTo(2.78, 3)
    expect(dSpacingHexagonal(a, c, [0, 0, 2])).toBeCloseTo(2.605, 3)
    expect(dSpacingHexagonal(a, c, [1, 0, 1])).toBeCloseTo(2.453, 3)
    expect(dSpacingCubic(5.43, [1, 1, 1])).toBeCloseTo(dSpacing3D(scLattice(5.43), [1, 1, 1]), 12)
    const ortho = { a1: [2, 0, 0] as Vec3, a2: [0, 3, 0] as Vec3, a3: [0, 0, 5] as Vec3 }
    expect(dSpacingOrthogonal(2, 3, 5, [1, 2, 3])).toBeCloseTo(dSpacing3D(ortho, [1, 2, 3]), 12)
  })

  it('[hkl] ⊥ (hkl) solo nel cubico (r. 1342–1344)', () => {
    expect(directionPlaneNormalAngle(scLattice(1), [2, 3, 3])).toBeCloseTo(0, 7)
    const hex = buildStructure('hcp', 1).cell
    expect(directionPlaneNormalAngle(hex, [1, 0, 0]) / DEG).toBeGreaterThan(1)
    const ortho = { a1: [1, 0, 0] as Vec3, a2: [0, 2, 0] as Vec3, a3: [0, 0, 3] as Vec3 }
    expect(directionPlaneNormalAngle(ortho, [1, 1, 0]) / DEG).toBeGreaterThan(1)
  })
})
