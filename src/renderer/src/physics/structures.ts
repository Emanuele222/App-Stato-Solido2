/**
 * Strutture cristalline (reticolo + base), costanti reticolari, impacchettamento,
 * coordinazione, simmetrie e indici di Miller.
 *
 * Fonte unica: materiale/struttura-cristallina/dispensa.tex (§3–§11; righe citate).
 * TypeScript puro. Unità: Å, angoli in radianti.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * API PER GLI AUTORI DELLE SEZIONI
 * ─────────────────────────────────────────────────────────────────────────────
 * Tipi: BasisAtom { species, frac }, CrystalStructure (vedi sotto), Structure2D
 *
 * Strutture 3D (tabella r. 1197–1216)
 *   buildStructure(id, a, { c?, cOverA?, u?, species? })    id ∈ STRUCTURE_IDS:
 *     'sc' 'bcc' 'fcc' 'hex' 'hcp' 'nacl' 'cscl' 'diamond' 'zincblende' 'wurtzite'
 *   CrystalStructure.lattice/basis       vettori primitivi + base in coordinate frazionarie
 *   CrystalStructure.cell/cellBasis      cella convenzionale (cubo o prisma rombico) e tutti
 *                                        i suoi atomi: è la descrizione usata per (hkl) e S_G
 *   LATTICE_PRESETS                       costanti reticolari delle tabelle della dispensa
 *   atomPositions(s)                      posizioni cartesiane della base
 *   atomsInPolyhedron(s, poly)            atomi disegnati e contati (es. diamante 18 → 8)
 *   atomsInConventionalCell(s)            pesi «di cella» della tabella r. 443–457 (vertice ⅛…)
 *   atomsInHexagonalPrism(s)              pesi d'angolo (vertice ⅙, r. 902–906, 956–957)
 *   coordinationShell(s, i, tol?)         primi vicini con tolleranza fisica (default 10 %):
 *                                         HCP reale 6 + 6 = 12, GaN 3 + 1 = 4; distanze distinte
 *   coordinationNumber(s, i, tol?)        = coordinationShell(…).count
 *   coordinationShells(s, i, n)           gusci a distanza esattamente uguale (tolleranza 1e-7)
 *   contactRadius(s), packingFraction(s)  f = N·(4/3)πR³/V con sfere a contatto
 *   IDEAL_C_OVER_A = √(8/3), wurtziteBondLengths(a, c, u)
 *   hasInversionCenter(s)                 diamante sì (a metà legame), zincoblenda no
 *   isBravaisStructure(s), isBravaisStructure2D(s2)   «tutti i siti hanno lo stesso intorno?»
 *
 * Strutture 2D: honeycombStructure(a), nacl2DStructure(d), squareWithCenterStructure(a, same)
 *
 * Miller (§11)
 *   toFraction(x), reduceToIntegers(v)
 *   millerFromIntercepts([p, q, r], maxDen?)  → { reciprocals, multiplier, hkl } (∞ ammesso, anche
 *                                    negativi; maxDen = denominatore massimo con cui leggere le intercette)
 *   directionFromPoints(P₁, P₂)      → [uvw]
 *   familyMembers(system, hkl), familyMultiplicity(system, hkl)   ⟨100⟩ 6, ⟨110⟩ 12, ⟨111⟩ 8
 *   dSpacingCubic, dSpacingOrthogonal, dSpacingHexagonal          (uguali a 2π/|G|)
 *   directionPlaneNormalAngle(cell, hkl)   angolo tra [hkl] e la normale a (hkl): 0 solo nel cubico
 * ─────────────────────────────────────────────────────────────────────────────
 */
import {
  add3,
  angleBetween3,
  bccLattice,
  cellVolume3D,
  countPointsInCell3D,
  countPointsInPolyhedron,
  fccLattice,
  fromFractional3D,
  gVector3D,
  hexagonalLattice,
  hexagonalPrism,
  latticePointsInSphere3D,
  norm3,
  scale3,
  scLattice,
  sub3,
  type ConvexPolyhedron,
  type Lattice2D,
  type Lattice3D,
  type NeighborShell,
  type PointPosition3D,
  type Vec2,
  type Vec3
} from './lattice'

// ═════════════════════════════════════════════════════════════════════════════
// Strutture 3D
// ═════════════════════════════════════════════════════════════════════════════

export const STRUCTURE_IDS = ['sc', 'bcc', 'fcc', 'hex', 'hcp', 'nacl', 'cscl', 'diamond', 'zincblende', 'wurtzite'] as const
export type StructureId = (typeof STRUCTURE_IDS)[number]

export interface BasisAtom {
  readonly species: string
  /** Coordinate frazionarie (x y z della dispensa, r. 526–529). */
  readonly frac: Vec3
}

export interface CrystalStructure {
  readonly id: StructureId
  /** Sistema della cella convenzionale: decide le famiglie {hkl} e le formule di d_hkl. */
  readonly system: 'cubic' | 'hexagonal'
  /** Reticolo di Bravais sottostante. */
  readonly bravais: 'sc' | 'bcc' | 'fcc' | 'hexagonal'
  readonly a: number
  /** c per gli esagonali; uguale ad a per i cubici. */
  readonly c: number
  /** Parametro interno della wurtzite (r. 1150–1157). */
  readonly u?: number
  /** Specie distinte nell'ordine della base. */
  readonly species: readonly string[]
  /** Vettori primitivi (scelti come nella dispensa, vedi buildStructure). */
  readonly lattice: Lattice3D
  /** Base nella cella primitiva, coordinate frazionarie rispetto a `lattice`. */
  readonly basis: readonly BasisAtom[]
  /** Cella convenzionale: il cubo per i cubici, il prisma rombico (= primitiva) per gli esagonali. */
  readonly cell: Lattice3D
  /** Tutti gli atomi della cella convenzionale, coordinate frazionarie rispetto a `cell`. */
  readonly cellBasis: readonly BasisAtom[]
}

const FCC4: readonly Vec3[] = [
  [0, 0, 0],
  [0.5, 0.5, 0],
  [0.5, 0, 0.5],
  [0, 0.5, 0.5]
]

const wrap = (x: number): number => {
  const y = x - Math.floor(x)
  return y > 1 - 1e-12 ? 0 : y
}
const shift = (f: Vec3, t: Vec3): Vec3 => [wrap(f[0] + t[0]), wrap(f[1] + t[1]), wrap(f[2] + t[2])]

/** c/a ideale della HCP (e della wurtzite ideale): √(8/3) ≃ 1,633 (r. 946–951). */
export const IDEAL_C_OVER_A = Math.sqrt(8 / 3)

/** u ideale della wurtzite: 3/8 (r. 1153). */
export const IDEAL_WURTZITE_U = 3 / 8

export interface BuildStructureOptions {
  /** c in Å (esagonali). In alternativa cOverA; per default c/a ideale. */
  readonly c?: number
  readonly cOverA?: number
  /** Parametro u della wurtzite; per default 3/8. */
  readonly u?: number
  /** Nomi delle specie nell'ordine della base (es. ['K', 'Cl'] per il KCl). */
  readonly species?: readonly string[]
}

/**
 * Costruisce una struttura come reticolo + base (tabella r. 1197–1216).
 * Scelte dei vettori primitivi, tutte dalla dispensa:
 * - sc, cscl: a x̂, a ŷ, a ẑ (r. 759–760);
 * - bcc: eq. `bcc` (r. 769); fcc e nacl: eq. `fcc` (r. 783), con Cl in ½(a₁+a₂+a₃) = a/2(1,1,1);
 * - diamond e zincblende: a₁ = a/2(0,1,1), a₂ = a/2(1,0,1), a₃ = a/2(1,1,0) come nel riquadro
 *   r. 1119–1131, IN ORDINE DIVERSO dall'eq. `fcc`; B₂ = ¼(a₁+a₂+a₃) = a/4(1,1,1);
 * - hex, hcp, wurtzite: eq. `hex` (r. 889–891), con a₁, a₂ a 120° (non 60°). Le coordinate
 *   frazionarie ⅔⅓½ della HCP e della wurtzite valgono con qualunque coppia a 120°; con una
 *   coppia a 60° servirebbero ⅓⅓ (r. 1176–1188). Nel paragrafo sulla wurtzite la dispensa usa
 *   un'altra coppia a 120°, a₁ = a(½, −√3/2, 0), a₂ = a(½, √3/2, 0) (r. 1143–1149): le
 *   coordinate sono le stesse, la struttura è la stessa ruotata.
 */
export function buildStructure(id: StructureId, a: number, opts: BuildStructureOptions = {}): CrystalStructure {
  if (!(a > 0)) throw new RangeError(`costante reticolare non valida: ${a}`)
  const sp = opts.species
  const one = (def: string): string => sp?.[0] ?? def
  const two = (d1: string, d2: string): [string, string] => [sp?.[0] ?? d1, sp?.[1] ?? d2]
  const cube = scLattice(a)
  switch (id) {
    case 'sc': {
      const s = one('A')
      return cubicStructure(id, 'sc', a, scLattice(a), [{ species: s, frac: [0, 0, 0] }], cube, [{ species: s, frac: [0, 0, 0] }])
    }
    case 'bcc': {
      const s = one('A')
      return cubicStructure(id, 'bcc', a, bccLattice(a), [{ species: s, frac: [0, 0, 0] }], cube, [
        { species: s, frac: [0, 0, 0] },
        { species: s, frac: [0.5, 0.5, 0.5] }
      ])
    }
    case 'fcc': {
      const s = one('A')
      return cubicStructure(
        id,
        'fcc',
        a,
        fccLattice(a),
        [{ species: s, frac: [0, 0, 0] }],
        cube,
        FCC4.map((f) => ({ species: s, frac: f }))
      )
    }
    case 'nacl': {
      // Na 000, Cl ½½½ (tabella r. 1206, testo r. 998–1000); nella cella: 4 Na + 4 Cl (r. 1002–1009).
      const [na, cl] = two('Na', 'Cl')
      return cubicStructure(
        id,
        'fcc',
        a,
        fccLattice(a),
        [
          { species: na, frac: [0, 0, 0] },
          { species: cl, frac: [0.5, 0.5, 0.5] }
        ],
        cube,
        [...FCC4.map((f) => ({ species: na, frac: f })), ...FCC4.map((f) => ({ species: cl, frac: shift(f, [0.5, 0.5, 0.5]) }))]
      )
    }
    case 'cscl': {
      // reticolo cubico semplice con base Cs 000, Cl ½½½: NON è BCC (r. 1071–1077).
      const [cs, cl] = two('Cs', 'Cl')
      const basis: BasisAtom[] = [
        { species: cs, frac: [0, 0, 0] },
        { species: cl, frac: [0.5, 0.5, 0.5] }
      ]
      return cubicStructure(id, 'sc', a, scLattice(a), basis, cube, basis)
    }
    case 'diamond':
    case 'zincblende': {
      const [s1, s2] = id === 'diamond' ? [one('C'), one('C')] : two('Zn', 'S')
      const h = a / 2
      const lat: Lattice3D = { a1: [0, h, h], a2: [h, 0, h], a3: [h, h, 0] }
      return cubicStructure(
        id,
        'fcc',
        a,
        lat,
        [
          { species: s1, frac: [0, 0, 0] },
          { species: s2, frac: [0.25, 0.25, 0.25] }
        ],
        cube,
        [...FCC4.map((f) => ({ species: s1, frac: f })), ...FCC4.map((f) => ({ species: s2, frac: shift(f, [0.25, 0.25, 0.25]) }))]
      )
    }
    case 'hex':
    case 'hcp':
    case 'wurtzite': {
      const c = opts.c ?? a * (opts.cOverA ?? IDEAL_C_OVER_A)
      if (!(c > 0)) throw new RangeError(`c non valido: ${c}`)
      const lat = hexagonalLattice(a, c)
      let basis: BasisAtom[]
      let u: number | undefined
      if (id === 'hex') basis = [{ species: one('A'), frac: [0, 0, 0] }]
      else if (id === 'hcp') {
        // HCP: 000 e ⅔⅓½ con i vettori dell'eq. hex (r. 931–937)
        const s = one('A')
        basis = [
          { species: s, frac: [0, 0, 0] },
          { species: s, frac: [2 / 3, 1 / 3, 0.5] }
        ]
      } else {
        // wurtzite: Ga 000 e ⅔⅓½; N 00u e ⅔⅓(½+u) (r. 1151–1152)
        u = opts.u ?? IDEAL_WURTZITE_U
        const [ga, n] = two('Ga', 'N')
        basis = [
          { species: ga, frac: [0, 0, 0] },
          { species: ga, frac: [2 / 3, 1 / 3, 0.5] },
          { species: n, frac: [0, 0, wrap(u)] },
          { species: n, frac: [2 / 3, 1 / 3, wrap(0.5 + u)] }
        ]
      }
      const species = [...new Set(basis.map((b) => b.species))]
      const base = { id, system: 'hexagonal' as const, bravais: 'hexagonal' as const, a, c, species, lattice: lat, basis, cell: lat, cellBasis: basis }
      return u === undefined ? base : { ...base, u }
    }
  }
}

function cubicStructure(
  id: StructureId,
  bravais: 'sc' | 'bcc' | 'fcc',
  a: number,
  lattice: Lattice3D,
  basis: BasisAtom[],
  cell: Lattice3D,
  cellBasis: BasisAtom[]
): CrystalStructure {
  const species = [...new Set(basis.map((b) => b.species))]
  return { id, system: 'cubic', bravais, a, c: a, species, lattice, basis, cell, cellBasis }
}

export interface LatticePreset {
  /** Etichetta come nella dispensa (es. «Sn grigio», «CuZn (ottone β)»). */
  readonly material: string
  readonly structure: StructureId
  /**
   * Costante reticolare a in Å, se la dispensa la dà. Per Co, Ti, Be, Zn (HCP) e GaN
   * (wurtzite) la dispensa dà solo c/a (e u per il GaN): a resta assente e non va inventato.
   */
  readonly a?: number
  /** c in Å (solo Mg di E26). */
  readonly c?: number
  /** c/a, se la dispensa dà solo il rapporto. */
  readonly cOverA?: number
  readonly u?: number
  readonly species?: readonly string[]
  /** Condizioni di misura date dalla dispensa (es. «a 4,2 K»). */
  readonly note?: string
  /** Righe della dispensa da cui viene il valore usato. */
  readonly source: string
}

// Tabelle di Kittel a r. 875–880: temperatura ambiente salvo i casi annotati.
const fccPresets: [string, number, string?][] = [
  ['Cu', 3.61], ['Ag', 4.09], ['Au', 4.08], ['Al', 4.05], ['Ni', 3.52], ['Pb', 4.95], ['Pt', 3.92],
  ['Pd', 3.89], ['Ir', 3.84], ['Ca', 5.58], ['Ne', 4.43, 'a 4,2 K'], ['Ar', 5.26, 'a 4,2 K'],
  ['Kr', 5.72, 'a 58 K'], ['Xe', 6.2, 'a 58 K']
]
const bccPresets: [string, number, string?][] = [
  ['Fe', 2.87], ['Cr', 2.88], ['Mo', 3.15], ['W', 3.16], ['V', 3.02], ['Nb', 3.3], ['Ta', 3.31],
  ['Ba', 5.02], ['Li', 3.49, 'a 78 K'], ['Cs', 6.05, 'a 78 K'], ['Na', 4.23, 'a 5 K'], ['K', 5.23, 'a 5 K'],
  ['Rb', 5.59, 'a 5 K']
]
const naclPresets: [string, number, string, string][] = [
  ['LiH', 4.08, 'Li', 'H'], ['MgO', 4.2, 'Mg', 'O'], ['MnO', 4.43, 'Mn', 'O'], ['NaCl', 5.63, 'Na', 'Cl'],
  ['AgBr', 5.77, 'Ag', 'Br'], ['PbS', 5.92, 'Pb', 'S'], ['KCl', 6.29, 'K', 'Cl'], ['KBr', 6.59, 'K', 'Br']
]
const csclPresets: [string, number, string, string][] = [
  ['BeCu', 2.7, 'Be', 'Cu'], ['AlNi', 2.88, 'Al', 'Ni'], ['CuZn (ottone β)', 2.94, 'Cu', 'Zn'], ['CuPd', 2.99, 'Cu', 'Pd'],
  ['AgMg', 3.28, 'Ag', 'Mg'], ['LiHg', 3.29, 'Li', 'Hg'], ['NH₄Cl', 3.87, 'NH₄', 'Cl'], ['TlBr', 3.97, 'Tl', 'Br'],
  ['CsCl', 4.11, 'Cs', 'Cl'], ['TlI', 4.2, 'Tl', 'I']
]

const withNote = (note: string | undefined): { note?: string } => (note ? { note } : {})

/**
 * Costanti reticolari delle tabelle della dispensa (Å). Dove la dispensa dà due
 * valori, `source` dice quale riga è usata: NaCl 5,63 (tabella r. 1030; E24 usa
 * 5,64, vedi POWDER_PRESETS), W 3,16 (r. 879; E25 ricava 3,165), Al 4,05 (r. 877;
 * altrove 4,0496 e 4,0495).
 */
export const LATTICE_PRESETS: readonly LatticePreset[] = [
  ...fccPresets.map(([m, a, note]) => ({ material: m, structure: 'fcc' as const, a, species: [m], ...withNote(note), source: 'r. 876–878' })),
  ...bccPresets.map(([m, a, note]) => ({ material: m, structure: 'bcc' as const, a, species: [m], ...withNote(note), source: 'r. 878–880' })),
  ...naclPresets.map(([m, a, s1, s2]) => ({ material: m, structure: 'nacl' as const, a, species: [s1, s2], source: 'tabella r. 1027–1030' })),
  ...csclPresets.map(([m, a, s1, s2]) => ({ material: m, structure: 'cscl' as const, a, species: [s1, s2], source: 'tabella r. 1059–1063' })),
  { material: 'C', structure: 'diamond', a: 3.57, species: ['C'], source: 'r. 1104–1105' },
  { material: 'Si', structure: 'diamond', a: 5.43, species: ['Si'], source: 'r. 1105 (le polveri di E21 usano 5,431, r. 2876)' },
  { material: 'Ge', structure: 'diamond', a: 5.66, species: ['Ge'], source: 'r. 1105' },
  { material: 'Sn grigio', structure: 'diamond', a: 6.49, species: ['Sn'], source: 'r. 1105–1106' },
  { material: 'ZnS', structure: 'zincblende', a: 5.41, species: ['Zn', 'S'], source: 'r. 1116' },
  { material: 'GaAs', structure: 'zincblende', a: 5.65, species: ['Ga', 'As'], source: 'r. 1116' },
  { material: 'ZnSe', structure: 'zincblende', a: 5.67, species: ['Zn', 'Se'], source: 'r. 1117' },
  { material: 'SiC', structure: 'zincblende', a: 4.35, species: ['Si', 'C'], source: 'r. 1117' },
  { material: 'Mg', structure: 'hcp', a: 3.21, c: 5.21, species: ['Mg'], source: 'E26 (testo r. 3213, soluzione r. 3432–3437); la tabella r. 953 dà c/a 1,62, qui c/a = 5,21/3,21 = 1,623' },
  // Co, Ti, Be, Zn: la dispensa dà solo c/a (r. 953–954), non a.
  { material: 'Co', structure: 'hcp', cOverA: 1.62, species: ['Co'], source: 'solo c/a, r. 953' },
  { material: 'Ti', structure: 'hcp', cOverA: 1.59, species: ['Ti'], source: 'solo c/a, r. 953' },
  { material: 'Be', structure: 'hcp', cOverA: 1.58, species: ['Be'], source: 'solo c/a, r. 954' },
  { material: 'Zn', structure: 'hcp', cOverA: 1.86, species: ['Zn'], source: 'solo c/a, r. 954' },
  // GaN: la dispensa dà solo c/a e u (r. 1156–1157), non a.
  { material: 'GaN', structure: 'wurtzite', cOverA: 1.63, u: 0.38, species: ['Ga', 'N'], source: 'solo c/a e u, r. 1156–1157' }
]

/** Posizioni cartesiane (Å) degli atomi della base primitiva. */
export function atomPositions(s: CrystalStructure): Vec3[] {
  return s.basis.map((b) => fromFractional3D(s.lattice, b.frac))
}

export interface StructureAtom {
  readonly species: string
  readonly r: Vec3
  /** Indice dell'atomo nella base primitiva. */
  readonly basisIndex: number
}

/** Tutti gli atomi R + r_j entro `radius` da `center`. */
export function atomsInSphere(s: CrystalStructure, radius: number, center: Vec3 = [0, 0, 0]): StructureAtom[] {
  const pos = atomPositions(s)
  let reach = 0
  for (const p of pos) reach = Math.max(reach, norm3(p))
  const out: StructureAtom[] = []
  const r2 = radius * radius * (1 + 1e-9)
  for (const q of latticePointsInSphere3D(s.lattice, radius + reach, center)) {
    pos.forEach((p, j) => {
      const r = add3(q.r, p)
      const d = sub3(r, center)
      if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] <= r2) out.push({ species: s.basis[j].species, r, basisIndex: j })
    })
  }
  return out
}

export interface AtomCount {
  /** Atomi contati, somma dei pesi. */
  readonly total: number
  /** Atomi contati per specie (es. NaCl: Na 4, Cl 4). */
  readonly bySpecies: Readonly<Record<string, number>>
  /** Atomi disegnati (peso > 0), con peso e posizione rispetto al poliedro. */
  readonly atoms: readonly { readonly species: string; readonly r: Vec3; readonly weight: number; readonly position: PointPosition3D }[]
  readonly drawn: number
}

/**
 * Atomi in un poliedro convesso con il peso d'angolo di countPointsInPolyhedron
 * (frazione di angolo solido): adatto a figure che non sono parallelepipedi, come il
 * prisma esagonale (r. 902–906). Per le celle usare atomsInConventionalCell.
 */
export function atomsInPolyhedron(s: CrystalStructure, poly: ConvexPolyhedron): AtomCount {
  let cen: Vec3 = [0, 0, 0]
  for (const v of poly.vertices) cen = add3(cen, v)
  cen = [cen[0] / poly.vertices.length, cen[1] / poly.vertices.length, cen[2] / poly.vertices.length]
  let rad = 0
  for (const v of poly.vertices) rad = Math.max(rad, norm3(sub3(v, cen)))
  const cands = atomsInSphere(s, rad * 1.001 + 1e-9, cen)
  const bySpecies: Record<string, number> = {}
  const atoms: { species: string; r: Vec3; weight: number; position: PointPosition3D }[] = []
  let total = 0
  for (const sp of s.species) {
    const pts = cands.filter((x) => x.species === sp).map((x) => x.r)
    const cnt = countPointsInPolyhedron(poly, pts)
    bySpecies[sp] = cnt.total
    total += cnt.total
    for (const p of cnt.points) atoms.push({ species: sp, r: p.point, weight: p.weight, position: p.position })
  }
  return { total, bySpecies, atoms, drawn: atoms.length }
}

/**
 * Atomi nella cella convenzionale (cubo per i cubici, prisma rombico per gli
 * esagonali) con i pesi «di cella» della tabella r. 443–457: vertice ⅛, spigolo ¼,
 * faccia ½, interno 1, anche nel prisma rombico. Diamante 18 disegnati, 8 contati
 * (r. 1089–1091); NaCl 4 + 4 (r. 1002–1009).
 */
export function atomsInConventionalCell(s: CrystalStructure): AtomCount {
  const { a1, a2, a3 } = s.cell
  const cen = scale3(add3(add3(a1, a2), a3), 0.5)
  const rad = Math.max(...[[1, 1, 1], [1, 1, -1], [1, -1, 1], [-1, 1, 1]].map((t) => norm3(fromFractional3D(s.cell, [t[0], t[1], t[2]])) / 2))
  const cands = atomsInSphere(s, rad * 1.001 + 1e-9, cen)
  const bySpecies: Record<string, number> = {}
  const atoms: { species: string; r: Vec3; weight: number; position: PointPosition3D }[] = []
  let total = 0
  for (const sp of s.species) {
    const cnt = countPointsInCell3D(
      s.cell,
      cands.filter((x) => x.species === sp).map((x) => x.r)
    )
    bySpecies[sp] = cnt.total
    total += cnt.total
    for (const p of cnt.points) atoms.push({ species: sp, r: p.point, weight: p.weight, position: p.position })
  }
  return { total, bySpecies, atoms, drawn: atoms.length }
}

/**
 * Atomi nel prisma esagonale (solo esagonali), con i pesi d'angolo: 3 punti
 * nell'esagonale semplice, 12×⅙ + 2×½ + 3 = 6 atomi nella HCP (r. 902–906, 956–957).
 */
export function atomsInHexagonalPrism(s: CrystalStructure): AtomCount {
  if (s.system !== 'hexagonal') throw new RangeError('il prisma esagonale vale solo per le strutture esagonali')
  return atomsInPolyhedron(s, hexagonalPrism(s.a, s.c))
}

export interface CoordinationNeighbor {
  readonly species: string
  /** Vettore dall'atomo centrale al vicino (Å). */
  readonly r: Vec3
}

/**
 * Gusci di vicini dell'atomo `atomIndex` della base, raggruppati a distanza
 * esattamente uguale (tolleranza relativa 1e-7): nella HCP e nella wurtzite reali,
 * con c/a ≠ √(8/3), i 12 (o 4) primi vicini si dividono in due gusci. Per il numero
 * di coordinazione usare coordinationShell.
 */
export function coordinationShells(s: CrystalStructure, atomIndex = 0, nShells = 2): NeighborShell<CoordinationNeighbor>[] {
  const center = fromFractional3D(s.lattice, s.basis[atomIndex].frac)
  const step = Math.max(norm3(s.lattice.a1), norm3(s.lattice.a2), norm3(s.lattice.a3))
  for (let radius = 1.5 * step; ; radius *= 1.5) {
    const items = atomsInSphere(s, radius, center)
      .map((x) => ({ v: { species: x.species, r: sub3(x.r, center) }, d: norm3(sub3(x.r, center)) }))
      .filter((x) => x.d > 1e-9 * step)
      .sort((x, y) => x.d - y.d)
    const shells: { distance: number; vectors: CoordinationNeighbor[] }[] = []
    for (const it of items) {
      const last = shells[shells.length - 1]
      if (last && Math.abs(it.d - last.distance) <= 1e-7 * Math.max(1, last.distance)) last.vectors.push(it.v)
      else shells.push({ distance: it.d, vectors: [it.v] })
    }
    if (shells.length > nShells && shells[nShells - 1].distance < radius * (1 - 1e-9)) {
      return shells.slice(0, nShells).map((x) => ({ distance: x.distance, count: x.vectors.length, vectors: x.vectors }))
    }
  }
}

/**
 * Tolleranza di default dei primi vicini: le distanze fino a 1,1 volte la minima
 * contano come lo stesso guscio. Basta per HCP e wurtzite reali (Zn, c/a = 1,86:
 * 1,0946a contro a) e lascia fuori i secondi vicini del BCC (a contro 0,866a,
 * rapporto 1,155) e dell'esagonale semplice ideale (c = 1,633a).
 */
export const COORDINATION_TOLERANCE = 0.1

export interface CoordinationShell {
  /** Numero di coordinazione: primi vicini entro (1 + tolerance)·d_min. */
  readonly count: number
  readonly tolerance: number
  readonly minDistance: number
  readonly maxDistance: number
  /** Distanze distinte nel guscio, crescenti, con quanti vicini ciascuna (Mg: 6 + 6). */
  readonly distances: readonly { readonly distance: number; readonly count: number }[]
  readonly neighbors: readonly CoordinationNeighbor[]
}

/**
 * Primi vicini dell'atomo `atomIndex` con una tolleranza fisica: tutti quelli a
 * distanza ≤ (1 + tolerance)·d_min. Così la HCP reale ha 6 + 6 = 12 vicini (r. 927–929,
 * tabella r. 1210) e la wurtzite del GaN 3 + 1 = 4 (r. 1140, tabella r. 1211), come
 * nella dispensa, che li conta insieme anche quando c/a e u non sono ideali.
 */
export function coordinationShell(
  s: CrystalStructure,
  atomIndex = 0,
  tolerance = COORDINATION_TOLERANCE
): CoordinationShell {
  if (!(tolerance >= 0)) throw new RangeError(`tolleranza non valida: ${tolerance}`)
  for (let n = 4; ; n *= 2) {
    const shells = coordinationShells(s, atomIndex, n)
    const limit = shells[0].distance * (1 + tolerance) * (1 + 1e-9)
    const inside = shells.filter((x) => x.distance <= limit)
    if (inside.length < shells.length) {
      return {
        count: inside.reduce((acc, x) => acc + x.count, 0),
        tolerance,
        minDistance: inside[0].distance,
        maxDistance: inside[inside.length - 1].distance,
        distances: inside.map((x) => ({ distance: x.distance, count: x.count })),
        neighbors: inside.flatMap((x) => x.vectors)
      }
    }
  }
}

/**
 * Numero di coordinazione: quanti primi vicini ha l'atomo (r. 828–830), entro la
 * tolleranza di coordinationShell (default 10 %): SC 6, BCC 8, FCC 12, HCP 12 anche
 * reale, diamante 4, NaCl 6, CsCl 8, wurtzite 4 anche reale.
 */
export function coordinationNumber(s: CrystalStructure, atomIndex = 0, tolerance = COORDINATION_TOLERANCE): number {
  return coordinationShell(s, atomIndex, tolerance).count
}

/** Raggio delle sfere rigide a contatto: metà della distanza minima tra atomi (r. 831–838). */
export function contactRadius(s: CrystalStructure): number {
  let dmin = Infinity
  s.basis.forEach((_, i) => {
    dmin = Math.min(dmin, coordinationShells(s, i, 1)[0].distance)
  })
  return dmin / 2
}

/**
 * Frazione di impacchettamento f = N·(4/3)πR³/Ω, con N atomi nella cella primitiva
 * e R il raggio di contatto (r. 836–846, 956–963, 1098–1104): SC π/6 ≃ 0,52, BCC
 * √3π/8 ≃ 0,68, FCC e HCP ideale ≃ 0,74, esagonale semplice 0,37 (c = √(8/3)a) o
 * 0,60 (c = a), diamante π√3/16 ≃ 0,34. Sfere tutte uguali anche per le strutture
 * con due specie.
 */
export function packingFraction(s: CrystalStructure): number {
  const R = contactRadius(s)
  return (s.basis.length * (4 / 3) * Math.PI * R ** 3) / cellVolume3D(s.lattice)
}

/**
 * Legami della wurtzite (r. 1153–1156, E35 r. 3512–3517): quello lungo c vale u·c, i tre obliqui
 * √(a²/3 + c²(½ − u)²). Con c/a = √(8/3) e u = 3/8 sono tutti √(3/8)·a ≃ 0,612a.
 */
export function wurtziteBondLengths(a: number, c: number, u: number): { readonly axial: number; readonly oblique: number } {
  return { axial: u * c, oblique: Math.sqrt((a * a) / 3 + (c * (0.5 - u)) ** 2) }
}

// ── Simmetrie: inversione e «è di Bravais?» ─────────────────────────────────

interface FracAtom {
  readonly species: string
  readonly f: readonly number[]
}

const TOL_FRAC = 1e-6

function sameModOne(x: readonly number[], y: readonly number[]): boolean {
  return x.every((xi, i) => {
    const d = xi - y[i]
    return Math.abs(d - Math.round(d)) < TOL_FRAC
  })
}

/** Vero se la trasformazione manda ogni atomo su un atomo della stessa specie (modulo il reticolo). */
function mapsOntoItself(atoms: readonly FracAtom[], map: (f: readonly number[]) => number[]): boolean {
  return atoms.every((at) => {
    const img = map(at.f)
    return atoms.some((b) => b.species === at.species && sameModOne(img, b.f))
  })
}

function bravaisCheck(atoms: readonly FracAtom[]): { isBravais: boolean; equivalentToFirst: boolean[] } {
  const f0 = atoms[0].f
  const eq = atoms.map((aj) => {
    if (aj.species !== atoms[0].species) return false
    const t = aj.f.map((x, i) => x - f0[i])
    return mapsOntoItself(atoms, (f) => f.map((x, i) => x + t[i]))
  })
  return { isBravais: eq.every((x) => x), equivalentToFirst: eq }
}

export interface BravaisTest {
  /** Vero se ogni sito ha lo stesso intorno, con la stessa orientazione, di ogni altro (r. 263–268). */
  readonly isBravais: boolean
  /** Per ogni atomo della base: la traslazione che lo porta sul primo lascia invariata la struttura? */
  readonly equivalentToFirst: readonly boolean[]
}

/**
 * «È di Bravais?» (r. 312–349): tutti i siti sono equivalenti per traslazione?
 * HCP no (r. 940–944), diamante no, CsCl no; CsCl con due atomi uguali sì (è il BCC, r. 1071–1074).
 */
export function isBravaisStructure(s: CrystalStructure): BravaisTest {
  return bravaisCheck(s.basis.map((b) => ({ species: b.species, f: b.frac })))
}

/**
 * Centro di inversione (r. 735–741): esiste un punto p tale che 2p − r manda ogni
 * atomo su un atomo della stessa specie? Diamante sì, a metà di un legame;
 * zincoblenda no. Restituisce anche p (coordinate cartesiane), se c'è.
 */
export function hasInversionCenter(s: CrystalStructure): { readonly has: boolean; readonly center?: Vec3 } {
  const atoms: FracAtom[] = s.basis.map((b) => ({ species: b.species, f: b.frac }))
  const f0 = atoms[0].f
  for (const b of atoms) {
    if (b.species !== atoms[0].species) continue
    for (let n = 0; n < 8; n++) {
      const t = [n & 1, (n >> 1) & 1, (n >> 2) & 1]
      const p = f0.map((x, i) => (x + b.f[i] + t[i]) / 2)
      if (mapsOntoItself(atoms, (f) => f.map((x, i) => 2 * p[i] - x))) {
        return { has: true, center: fromFractional3D(s.lattice, [p[0], p[1], p[2]]) }
      }
    }
  }
  return { has: false }
}

// ── Strutture 2D ────────────────────────────────────────────────────────────

export interface Structure2D {
  readonly id: string
  readonly lattice: Lattice2D
  readonly basis: readonly { readonly species: string; readonly frac: Vec2 }[]
}

/**
 * Nido d'ape: reticolo triangolare (a₁ = a x̂, a₂ = a(−½, √3/2)) con base A in 0 e
 * B in ⅔a₁ + ⅓a₂, a distanza a/√3 (r. 326–333). Non è di Bravais.
 */
export function honeycombStructure(a: number): Structure2D {
  return {
    id: 'honeycomb',
    lattice: { a1: [a, 0], a2: [-a / 2, (a * Math.sqrt(3)) / 2] },
    basis: [
      { species: 'C', frac: [0, 0] },
      { species: 'C', frac: [2 / 3, 1 / 3] }
    ]
  }
}

/**
 * «NaCl» 2D (r. 464–494): scacchiera di Na e Cl a distanza d. Reticolo quadrato di
 * lato √2·d ruotato di 45°, a₁ = (d, d), a₂ = (−d, d); base Na in 0 e Cl in (d, 0).
 */
export function nacl2DStructure(d: number): Structure2D {
  return {
    id: 'nacl2d',
    lattice: { a1: [d, d], a2: [-d, d] },
    basis: [
      { species: 'Na', frac: [0, 0] },
      { species: 'Cl', frac: [0.5, -0.5] }
    ]
  }
}

/**
 * Quadrato di lato a con un atomo al centro di ogni quadrato (r. 320–324): con
 * `sameSpecies` falso è A + A₁ (reticolo quadrato con base); vero, è un «quadrato
 * centrato», cioè un quadrato di lato a/√2 ruotato di 45° (r. 572–574).
 */
export function squareWithCenterStructure(a: number, sameSpecies: boolean): Structure2D {
  return {
    id: 'square-centered',
    lattice: { a1: [a, 0], a2: [0, a] },
    basis: [
      { species: 'A', frac: [0, 0] },
      { species: sameSpecies ? 'A' : 'A₁', frac: [0.5, 0.5] }
    ]
  }
}

/** «È di Bravais?» per una struttura 2D: il nido d'ape no (intorni ruotati di 180°, r. 326–333). */
export function isBravaisStructure2D(s: Structure2D): BravaisTest {
  return bravaisCheck(s.basis.map((b) => ({ species: b.species, f: b.frac })))
}

// ═════════════════════════════════════════════════════════════════════════════
// Indici di Miller
// ═════════════════════════════════════════════════════════════════════════════

export interface Fraction {
  readonly num: number
  readonly den: number
}

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) {
    const t = a % b
    a = b
    b = t
  }
  return a
}

function lcm(a: number, b: number): number {
  return (a / gcd(a, b)) * b
}

/** Frazione ridotta p/q (q > 0) che approssima x, con q ≤ maxDen (frazioni continue). */
export function toFraction(x: number, maxDen = 1000): Fraction {
  if (!Number.isFinite(x)) throw new RangeError(`numero non finito: ${x}`)
  const sign = x < 0 ? -1 : 1
  let y = Math.abs(x)
  let h0 = 0
  let h1 = 1
  let k0 = 1
  let k1 = 0
  for (let i = 0; i < 64; i++) {
    const ai = Math.floor(y)
    const h2 = ai * h1 + h0
    const k2 = ai * k1 + k0
    if (k2 > maxDen) break
    h0 = h1
    h1 = h2
    k0 = k1
    k1 = k2
    const frac = y - ai
    if (Math.abs(h1 / k1 - Math.abs(x)) <= 1e-9 * Math.max(1, Math.abs(x)) || frac < 1e-12) break
    y = 1 / frac
  }
  return { num: sign * h1, den: k1 }
}

/**
 * I più piccoli interi nello stesso rapporto delle componenti (r. 1231–1232):
 * (1, ½, 0) → [2 1 0]. Lancia RangeError per il vettore nullo.
 */
export function reduceToIntegers(v: readonly number[]): number[] {
  const fr = v.map((x) => toFraction(x))
  const m = fr.reduce((acc, f) => lcm(acc, f.den), 1)
  const ints = fr.map((f) => (f.num * m) / f.den)
  const g = ints.reduce((acc, x) => gcd(acc, x), 0)
  if (g === 0) throw new RangeError('vettore nullo')
  return ints.map((x) => x / g + 0)
}

export interface MillerFromIntercepts {
  readonly intercepts: readonly number[]
  /** Passo 2: reciproci delle intercette (∞ → 0). */
  readonly reciprocals: readonly Fraction[]
  /** Passo 3: per quanto si moltiplica (mcm dei denominatori; 1 se sono già interi). */
  readonly multiplier: number
  /** Passo 4: (hkl). */
  readonly hkl: Vec3
}

/**
 * Indici di Miller dalle intercette, in unità di a, b, c (r. 1272–1306): reciproci,
 * poi si moltiplica per il denominatore comune. Come nella tabella r. 1286–1306 non
 * si divide per un fattore comune: ½ ∞ ∞ dà (200), che indica piani a spaziatura
 * dimezzata (r. 1333–1334). ∞ (Infinity) ammesso; intercetta 0 vietata (piano per
 * l'origine: si sposta l'origine, r. 1276–1277). Con assi obliqui (½ ½ 1 → (221))
 * il calcolo è lo stesso. Le intercette sono lette come frazioni con denominatore
 * ≤ maxDen (default 1000): con maxDen = 12, 0,333 diventa ⅓ e (0,333; 1; ∞) dà (310).
 */
export function millerFromIntercepts(intercepts: readonly [number, number, number], maxDen = 1000): MillerFromIntercepts {
  const reciprocals = intercepts.map((x): Fraction => {
    if (x === 0) throw new RangeError('intercetta nulla: il piano passa per l’origine')
    if (!Number.isFinite(x)) return { num: 0, den: 1 }
    const f = toFraction(x, maxDen)
    return f.num < 0 ? { num: -f.den, den: -f.num } : { num: f.den, den: f.num }
  })
  const multiplier = reciprocals.reduce((acc, f) => lcm(acc, f.den), 1)
  const hkl = reciprocals.map((f) => (f.num * multiplier) / f.den + 0) as unknown as Vec3
  return { intercepts, reciprocals, multiplier, hkl }
}

/**
 * Direzione [uvw] da P₁ a P₂ in coordinate frazionarie: P₂ − P₁ ridotto ai più
 * piccoli interi (r. 1240–1241; E10 r. 3336: da 0½1 a 100 → [2 1̄ 2̄]).
 */
export function directionFromPoints(p1: Vec3, p2: Vec3): Vec3 {
  const v = reduceToIntegers(sub3(p2, p1))
  return [v[0], v[1], v[2]]
}

export type FamilySystem = 'cubic' | 'hexagonal' | 'tetragonal' | 'orthorhombic'

/**
 * Membri di una famiglia ⟨uvw⟩ o {hkl} (versi opposti inclusi): nel cubico tutte le
 * permutazioni con tutti i segni (⟨100⟩ 6, ⟨110⟩ 12, ⟨111⟩ 8; r. 1244–1247 e
 * r. 1335–1337); nell'esagonale (classe 6/mmm) le permutazioni di (h, k, i = −h−k)
 * con segno globale e ±l ({100} 6, {002} 2, {101} 12, {110} 6); nel tetragonale
 * scambio h↔k e segni; nell'ortorombico solo i segni.
 */
export function familyMembers(system: FamilySystem, hkl: Vec3): Vec3[] {
  const [h, k, l] = hkl
  const out = new Map<string, Vec3>()
  const add = (v: Vec3): void => {
    const w: Vec3 = [v[0] + 0, v[1] + 0, v[2] + 0]
    out.set(w.join(','), w)
  }
  const signs = [1, -1]
  if (system === 'cubic') {
    const perms: Vec3[] = [
      [h, k, l],
      [h, l, k],
      [k, h, l],
      [k, l, h],
      [l, h, k],
      [l, k, h]
    ]
    for (const p of perms) for (const s0 of signs) for (const s1 of signs) for (const s2 of signs) add([s0 * p[0], s1 * p[1], s2 * p[2]])
  } else if (system === 'hexagonal') {
    const i = -h - k
    const t = [h, k, i]
    const perms = [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0]
    ]
    for (const p of perms) for (const s of signs) for (const sl of signs) add([s * t[p[0]], s * t[p[1]], sl * l])
  } else if (system === 'tetragonal') {
    for (const p of [
      [h, k],
      [k, h]
    ])
      for (const s0 of signs) for (const s1 of signs) for (const s2 of signs) add([s0 * p[0], s1 * p[1], s2 * l])
  } else {
    for (const s0 of signs) for (const s1 of signs) for (const s2 of signs) add([s0 * h, s1 * k, s2 * l])
  }
  return [...out.values()]
}

/** Numero di membri della famiglia (molteplicità nelle polveri). */
export function familyMultiplicity(system: FamilySystem, hkl: Vec3): number {
  return familyMembers(system, hkl).length
}

/** Cubico: d = a/√(h²+k²+l²) (r. 1667, tabella r. 2815). */
export function dSpacingCubic(a: number, hkl: Vec3): number {
  return a / Math.hypot(hkl[0], hkl[1], hkl[2])
}

/** Ortogonale: 1/d² = h²/a² + k²/b² + l²/c² (r. 1666, tabella r. 2816–2817). */
export function dSpacingOrthogonal(a: number, b: number, c: number, hkl: Vec3): number {
  return 1 / Math.sqrt((hkl[0] / a) ** 2 + (hkl[1] / b) ** 2 + (hkl[2] / c) ** 2)
}

/** Esagonale (γ = 120°): 1/d² = (4/3)(h² + hk + k²)/a² + l²/c² (tabella r. 2818). */
export function dSpacingHexagonal(a: number, c: number, hkl: Vec3): number {
  const [h, k, l] = hkl
  return 1 / Math.sqrt(((4 / 3) * (h * h + h * k + k * k)) / (a * a) + (l * l) / (c * c))
}

/**
 * Angolo tra la direzione [hkl] = h a + k b + l c e la normale ai piani (hkl),
 * cioè G_hkl: nullo solo nel cubico (r. 1341–1342, r. 2016–2020).
 */
export function directionPlaneNormalAngle(cell: Lattice3D, hkl: Vec3): number {
  const dir = fromFractional3D(cell, hkl)
  return angleBetween3(dir, gVector3D(cell, hkl))
}
