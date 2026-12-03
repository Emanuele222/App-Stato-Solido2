import { describe, expect, it } from 'vitest'
import {
  BRAVAIS_LATTICES_3D,
  bccLattice,
  braggLines2D,
  braggPlaneSignedDistance2D,
  bravaisLattice3D,
  brillouinZoneIndex2D,
  brillouinZones2D,
  cellArea2D,
  cellMultiplicity,
  cellVolume3D,
  classifyLattice2D,
  cellAnglesValid,
  cellPolygon2D,
  conventionalCell,
  countPointsInCell2D,
  countPointsInCell3D,
  countPointsInPolygon,
  countPointsInPolyhedron,
  cross3,
  det3,
  dot2,
  dot3,
  dSpacing2D,
  dSpacing3D,
  dualityMatrix2D,
  dualityMatrix3D,
  fccBrillouinPath,
  fccBrillouinPoints,
  fccLattice,
  firstBrillouinZone2D,
  firstBrillouinZone3D,
  foldPolygonToFirstZone2D,
  foldToFirstZone2D,
  gVector2D,
  gVector3D,
  hexagonalLattice,
  hexagonalPrism,
  intersectConvexPolygons,
  inverse3,
  isCrystallographicRotationOrder,
  isPrimitivePair,
  isPrimitiveTriple,
  lattice2D,
  lattice2DParams,
  latticePoints2D,
  latticePointsInSphere3D,
  mulMat3Vec3,
  neighborShells2D,
  neighborShells3D,
  norm2,
  norm3,
  parallelepiped,
  polygonArea,
  primitiveAngles,
  reciprocalCellArea2D,
  reciprocalCellVolume3D,
  reciprocalLattice2D,
  reciprocalLattice3D,
  reduceLattice2D,
  rotate2,
  rotationOrdersOfLattice2D,
  scLattice,
  toFractional2D,
  toFractional3D,
  transformBasis2D,
  translationCoverage,
  validAngleRange,
  wignerSeitz2D,
  wignerSeitz3D,
  type Lattice2D,
  type Lattice3D,
  type Mat3,
  type Polygon2,
  type Vec2,
  type Vec3
} from './lattice'

const DEG = Math.PI / 180
const TWO_PI = 2 * Math.PI

function expectVec(v: readonly number[], w: readonly number[], digits = 10): void {
  expect(v.length).toBe(w.length)
  v.forEach((x, i) => expect(x).toBeCloseTo(w[i], digits))
}

describe('lattice — vettori e matrici', () => {
  it('prodotto vettoriale, determinante e inversa 3×3 (limiti analitici)', () => {
    expectVec(cross3([1, 0, 0], [0, 1, 0]), [0, 0, 1])
    const m: Mat3 = [
      [2, 1, 0],
      [0, 1, 3],
      [1, 0, 1]
    ]
    expect(det3(m)).toBeCloseTo(2 * 1 - 1 * (0 - 3), 12) // 5
    const inv = inverse3(m)
    const v: Vec3 = [0.3, -1.2, 2.5]
    expectVec(mulMat3Vec3(inv, mulMat3Vec3(m, v)), v, 12)
    expect(() => inverse3([[1, 2, 3], [2, 4, 6], [0, 0, 1]])).toThrow(RangeError)
  })

  it('rotate2 di 90° e coordinate frazionarie 2D/3D', () => {
    expectVec(rotate2([1, 0], Math.PI / 2), [0, 1], 12)
    const l = lattice2D(2, 1.3, 70 * DEG)
    const r: Vec2 = [0.7, -1.9]
    const f = toFractional2D(l, r)
    expectVec([f[0] * l.a1[0] + f[1] * l.a2[0], f[0] * l.a1[1] + f[1] * l.a2[1]], r, 12)
    const l3 = fccLattice(4)
    expectVec(toFractional3D(l3, [2, 2, 0]), [1, 0, 0], 12)
  })
})

describe('lattice — reticoli 2D (r. 304–310, 553–589)', () => {
  it('costruttore da (|a₁|, |a₂|/|a₁|, φ) e parametri inversi', () => {
    const l = lattice2D(3, 1.4, 105 * DEG)
    const p = lattice2DParams(l)
    expect(p.a).toBeCloseTo(3, 12)
    expect(p.ratio).toBeCloseTo(1.4, 12)
    expect(p.phi).toBeCloseTo(105 * DEG, 12)
  })

  it('classifica i cinque reticoli 2D (tabella r. 553–565)', () => {
    expect(classifyLattice2D(lattice2D(1, 1.3, 75 * DEG)).kind).toBe('oblique')
    expect(classifyLattice2D(lattice2D(1, 1.5, 90 * DEG)).kind).toBe('rectangular')
    expect(classifyLattice2D(lattice2D(1, 1, 90 * DEG)).kind).toBe('square')
    expect(classifyLattice2D(lattice2D(1, 1, 120 * DEG)).kind).toBe('hexagonal')
    expect(classifyLattice2D(lattice2D(1, 1, 60 * DEG)).kind).toBe('hexagonal')
  })

  it('il «rombico» (|a₁| = |a₂|, φ qualsiasi) è il rettangolare centrato con 2 punti (r. 567–575)', () => {
    const c = classifyLattice2D(lattice2D(1, 1, 70 * DEG))
    expect(c.kind).toBe('centered-rectangular')
    expect(c.rhombic).toBe(true)
    expect(c.pointsPerConventionalCell).toBe(2)
    expect(dot2(c.conventional.a1, c.conventional.a2)).toBeCloseTo(0, 12)
    expect(Math.abs(c.conventional.a1[0] * c.conventional.a2[1] - c.conventional.a1[1] * c.conventional.a2[0])).toBeCloseTo(
      2 * cellArea2D(lattice2D(1, 1, 70 * DEG)),
      10
    )
    // E7: rettangolare centrato 4 × 3 Å dato con una coppia non rombica
    const ec = classifyLattice2D({ a1: [4, 0], a2: [2, 1.5] })
    expect(ec.kind).toBe('centered-rectangular')
    expect(ec.rhombic).toBe(false)
  })

  it('la classificazione non dipende dalla coppia scelta (base ridotta)', () => {
    const sq: Lattice2D = { a1: [1, 0], a2: [1, 1] } // det M = 1 rispetto al quadrato
    expect(classifyLattice2D(sq).kind).toBe('square')
    const r = reduceLattice2D({ a1: [1, 0], a2: [7, 1] })
    expect(norm2(r.a1)).toBeCloseTo(1, 12)
    expect(norm2(r.a2)).toBeCloseTo(1, 12)
  })

  it('isPrimitivePair: det M = ±1 (r. 304–310 e E1)', () => {
    expect(isPrimitivePair([[1, 0], [1, 1]])).toBe(true) // coppia 2: a₁′ = a₁, a₂′ = a₁ + a₂
    expect(isPrimitivePair([[2, 0], [0, 1]])).toBe(false) // coppia 4: det 2
    expect(isPrimitivePair([[1, 1], [0, 1]])).toBe(true) // E1 (a)
    expect(isPrimitivePair([[1, 1], [1, -1]])).toBe(false) // E1 (b), det −2
    expect(isPrimitiveTriple([[1, 0, 0], [0, 1, 0], [1, 1, 1]])).toBe(true)
    const sq: Lattice2D = { a1: [1, 0], a2: [0, 1] }
    expect(cellArea2D(transformBasis2D(sq, [[1, 1], [1, -1]]))).toBeCloseTo(2, 12) // quadrato di lato √2a, area 2a²
  })

  it('punti in un cerchio e in un rettangolo', () => {
    const sq: Lattice2D = { a1: [1, 0], a2: [0, 1] }
    expect(latticePoints2D(sq, { kind: 'circle', radius: 1 }).length).toBe(5)
    expect(latticePoints2D(sq, { kind: 'circle', radius: Math.SQRT2 }).length).toBe(9)
    expect(latticePoints2D(sq, { kind: 'rect', xMin: -0.5, xMax: 2.5, yMin: 0, yMax: 1 }).length).toBe(6)
  })

  it('restrizione cristallografica: 2cos(2π/n) intero solo per n = 1, 2, 3, 4, 6 (r. 577–589)', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].filter(isCrystallographicRotationOrder)).toEqual([1, 2, 3, 4, 6])
    expect(rotationOrdersOfLattice2D(lattice2D(1, 1, 90 * DEG))).toEqual([1, 2, 4])
    expect(rotationOrdersOfLattice2D(lattice2D(1, 1, 120 * DEG))).toEqual([1, 2, 3, 6])
    expect(rotationOrdersOfLattice2D(lattice2D(1, 1.3, 75 * DEG))).toEqual([1, 2])
  })
})

describe('lattice — reticoli 3D (r. 744–913)', () => {
  const a = 4.05

  it('Ω_BCC = a³/2 e Ω_FCC = a³/4 con i vettori delle eq. bcc ed fcc (r. 801–813)', () => {
    expect(cellVolume3D(scLattice(a))).toBeCloseTo(a ** 3, 10)
    expect(cellVolume3D(bccLattice(a))).toBeCloseTo(a ** 3 / 2, 10)
    expect(cellVolume3D(fccLattice(a))).toBeCloseTo(a ** 3 / 4, 10)
    expect(cellMultiplicity(a ** 3, cellVolume3D(fccLattice(a)))).toBeCloseTo(4, 12)
    expect(cellMultiplicity(a ** 3, cellVolume3D(bccLattice(a)))).toBeCloseTo(2, 12)
    // esagonale: Ω = (√3/2)a²c (r. 892–896)
    expect(cellVolume3D(hexagonalLattice(3, 5))).toBeCloseTo((Math.sqrt(3) / 2) * 9 * 5, 10)
  })

  it('angoli tra i vettori primitivi: BCC 109,47° (cos = −⅓), FCC 60° (r. 771–790)', () => {
    const b = primitiveAngles(bccLattice(a))
    expect(b.alpha / DEG).toBeCloseTo(109.47, 2)
    expect(Math.cos(b.beta)).toBeCloseTo(-1 / 3, 12)
    expect(Math.cos(b.gamma)).toBeCloseTo(-1 / 3, 12)
    const f = primitiveAngles(fccLattice(a))
    expect(f.alpha / DEG).toBeCloseTo(60, 10)
    expect(f.beta / DEG).toBeCloseTo(60, 10)
    expect(f.gamma / DEG).toBeCloseTo(60, 10)
    expect(primitiveAngles(hexagonalLattice(1, 2)).gamma / DEG).toBeCloseTo(120, 10)
  })

  it('i 14 reticoli di Bravais (tabella r. 609–629) con centrature e volumi', () => {
    expect(BRAVAIS_LATTICES_3D.length).toBe(14)
    const p = { a: 3, b: 4, c: 5, alpha: 80 * DEG, beta: 100 * DEG, gamma: 110 * DEG }
    for (const t of BRAVAIS_LATTICES_3D) {
      const L = bravaisLattice3D(t.system, t.centering, p)
      const V = cellVolume3D(L.conventional)
      expect(cellMultiplicity(V, cellVolume3D(L.primitive))).toBeCloseTo(L.pointsPerConventionalCell, 9)
    }
    expect(bravaisLattice3D('cubic', 'F', p).pointsPerConventionalCell).toBe(4)
    expect(bravaisLattice3D('cubic', 'I', p).pointsPerConventionalCell).toBe(2)
    expect(bravaisLattice3D('orthorhombic', 'C', p).pointsPerConventionalCell).toBe(2)
    // «cubico C» e «tetragonale F» non esistono (r. 633–639)
    expect(() => bravaisLattice3D('cubic', 'C', p)).toThrow(RangeError)
    expect(() => bravaisLattice3D('tetragonal', 'F', p)).toThrow(RangeError)
    // il cubico F riproduce l'eq. fcc, l'I l'eq. bcc
    const F = bravaisLattice3D('cubic', 'F', { ...p, a })
    expectVec(F.primitive.a1, fccLattice(a).a1, 12)
    expectVec(F.primitive.a2, fccLattice(a).a2, 12)
    const I = bravaisLattice3D('cubic', 'I', { ...p, a })
    expectVec(I.primitive.a1, bccLattice(a).a1, 12)
    // la cella esagonale coincide con l'eq. hex
    const H = conventionalCell({ a: 3, b: 3, c: 5, alpha: 90 * DEG, beta: 90 * DEG, gamma: 120 * DEG })
    expectVec(H.a2, hexagonalLattice(3, 5).a2, 12)
  })

  it('trigonale: α ∈ (0°, 120°) (tabella r. 622); a 120° conventionalCell lancia', () => {
    const r = validAngleRange('trigonal')!
    expect(r.angle).toBe('alpha')
    expect(r.max / DEG).toBeCloseTo(120, 12)
    const trig = (alpha: number) => ({ a: 2, b: 2, c: 2, alpha, beta: alpha, gamma: alpha })
    expect(cellAnglesValid(trig(119 * DEG))).toBe(true)
    expect(cellAnglesValid(trig(120 * DEG))).toBe(false)
    expect(() => conventionalCell(trig(120 * DEG))).toThrow(RangeError)
    expect(() => bravaisLattice3D('trigonal', 'R', trig(119 * DEG))).not.toThrow()
    expect(validAngleRange('monoclinic')?.angle).toBe('beta')
    expect(validAngleRange('cubic')).toBeNull()
  })
})

describe('lattice — conteggio dei punti (r. 447–462, 496–511, 902–907)', () => {
  const a = 1

  it('cubo: SC 8×⅛ = 1, BCC 8×⅛ + 1 = 2, FCC 8×⅛ + 6×½ = 4', () => {
    const cube = parallelepiped(scLattice(a))
    const pts = (l: Lattice3D) => latticePointsInSphere3D(l, 2 * a).map((q) => q.r)
    const sc = countPointsInPolyhedron(cube, pts(scLattice(a)))
    expect(sc.total).toBeCloseTo(1, 12)
    expect(sc.byPosition.vertex.count).toBe(8)
    sc.points.forEach((p) => expect(p.weight).toBeCloseTo(1 / 8, 12))
    const bcc = countPointsInPolyhedron(cube, pts(bccLattice(a)))
    expect(bcc.total).toBeCloseTo(2, 12)
    expect(bcc.byPosition.interior.count).toBe(1)
    const fcc = countPointsInPolyhedron(cube, pts(fccLattice(a)))
    expect(fcc.total).toBeCloseTo(4, 12)
    expect(fcc.byPosition.face.count).toBe(6)
    expect(fcc.byPosition.face.weight).toBeCloseTo(3, 12)
    // spigolo: ¼
    const edge = countPointsInPolyhedron(cube, [[0.5, 0, 0]])
    expect(edge.points[0].weight).toBeCloseTo(0.25, 12)
  })

  it('parallelepipedo primitivo obliquo del FCC: un solo punto (i pesi dei vertici sommano a 1)', () => {
    const l = fccLattice(a)
    const c = countPointsInPolyhedron(parallelepiped(l), latticePointsInSphere3D(l, 3).map((q) => q.r))
    expect(c.total).toBeCloseTo(1, 10)
    expect(c.byPosition.vertex.count).toBe(8)
  })

  it('prisma esagonale: 12×⅙ + 2×½ = 3 punti (r. 902–907)', () => {
    const l = hexagonalLattice(1, 1.6)
    const c = countPointsInPolyhedron(hexagonalPrism(1, 1.6), latticePointsInSphere3D(l, 3).map((q) => q.r))
    expect(c.total).toBeCloseTo(3, 10)
    expect(c.byPosition.vertex.count).toBe(12)
    c.points.filter((p) => p.position === 'vertex').forEach((p) => expect(p.weight).toBeCloseTo(1 / 6, 10))
    expect(hexagonalPrism(1, 1.6).volume).toBeCloseTo(3 * cellVolume3D(l), 10)
  })

  it('triangolo equilatero: 3×⅙ = ½ punto (r. 496–511); rettangolo 4×¼', () => {
    const tri: Polygon2 = [
      [0, 0],
      [1, 0],
      [0.5, Math.sqrt(3) / 2]
    ]
    const tl = lattice2D(1, 1, 60 * DEG)
    const pts = latticePoints2D(tl, { kind: 'circle', radius: 3 }).map((q) => q.r)
    const c = countPointsInPolygon(tri, pts)
    expect(c.total).toBeCloseTo(0.5, 12)
    c.points.forEach((p) => expect(p.weight).toBeCloseTo(1 / 6, 12))
    const rect: Polygon2 = [
      [0, 0],
      [2, 0],
      [2, 1],
      [0, 1]
    ]
    const rl: Lattice2D = { a1: [2, 0], a2: [0, 1] }
    const r = countPointsInPolygon(rect, latticePoints2D(rl, { kind: 'circle', radius: 4 }).map((q) => q.r))
    expect(r.total).toBeCloseTo(1, 12)
    r.points.forEach((p) => expect(p.weight).toBeCloseTo(0.25, 12))
  })
})

describe('lattice — pesi «di cella» (tabella r. 443–457)', () => {
  it('parallelogramma obliquo (φ = 70°): quattro vertici da ¼, un punto (didascalia r. 296–299)', () => {
    const l = lattice2D(1.3, 0.8, 70 * DEG)
    const pts = latticePoints2D(l, { kind: 'circle', radius: 5 }).map((q) => q.r)
    const c = countPointsInCell2D(l, pts)
    expect(c.total).toBeCloseTo(1, 12)
    expect(c.byPosition.vertex.count).toBe(4)
    c.points.forEach((p) => {
      expect(p.weight).toBe(0.25)
      expect(p.position).toBe('vertex')
    })
    // i pesi d'angolo dello stesso parallelogramma sono diversi (70/360 e 110/360), con la stessa somma
    const ang = countPointsInPolygon(cellPolygon2D(l), pts)
    expect(ang.total).toBeCloseTo(1, 12)
    expect(Math.min(...ang.points.map((p) => p.weight))).toBeCloseTo(70 / 360, 12)
  })

  it('(2a₁, a₂): 4×¼ + 2×½ = 2 (coppia 4 della figura vettori_primitivi, r. 296–299)', () => {
    const l = lattice2D(1, 1.2, 75 * DEG)
    const pts = latticePoints2D(l, { kind: 'circle', radius: 6 }).map((q) => q.r)
    const c = countPointsInCell2D(transformBasis2D(l, [[2, 0], [0, 1]]), pts)
    expect(c.total).toBeCloseTo(2, 12)
    expect(c.byPosition.vertex).toEqual({ count: 4, weight: 1 })
    expect(c.byPosition.edge).toEqual({ count: 2, weight: 1 })
    // con un'origine spostata il conto non cambia
    expect(countPointsInCell2D(transformBasis2D(l, [[2, 0], [0, 1]]), pts, [0.21, 0.13]).total).toBeCloseTo(2, 12)
  })

  it('romboedro primitivo del FCC: 8×⅛ = 1; cubo FCC: 8×⅛ + 6×½ = 4 (r. 458–459); spigolo ¼', () => {
    const a = 3.61
    const fcc = fccLattice(a)
    const pts = latticePointsInSphere3D(fcc, 3 * a).map((q) => q.r)
    const prim = countPointsInCell3D(fcc, pts)
    expect(prim.total).toBeCloseTo(1, 12)
    expect(prim.byPosition.vertex.count).toBe(8)
    prim.points.forEach((p) => expect(p.weight).toBe(0.125))
    const cube = countPointsInCell3D(scLattice(a), pts)
    expect(cube.total).toBeCloseTo(4, 12)
    expect(cube.byPosition.vertex).toEqual({ count: 8, weight: 1 })
    expect(cube.byPosition.face).toEqual({ count: 6, weight: 3 })
    expect(countPointsInCell3D(scLattice(1), [[0.5, 0, 0]]).points[0]).toMatchObject({ weight: 0.25, position: 'edge' })
    // cella a basi centrate (C): 8×⅛ + 2×½ = 2 (r. 459–460)
    const C = bravaisLattice3D('orthorhombic', 'C', { a: 3, b: 4, c: 5, alpha: 0, beta: 0, gamma: 0 })
    const cp = countPointsInCell3D(C.conventional, latticePointsInSphere3D(C.primitive, 12).map((q) => q.r))
    expect(cp.total).toBeCloseTo(2, 12)
    expect(() => countPointsInCell3D({ a1: [1, 0, 0], a2: [2, 0, 0], a3: [0, 0, 1] }, [])).toThrow(RangeError)
  })
})

describe('lattice — «prova a costruire la cella» (r. 464–511)', () => {
  it('triangolo: area ½Ω, nessuna sovrapposizione, lascia vuoti i triangoli capovolti', () => {
    const tl = lattice2D(1, 1, 60 * DEG)
    const tri: Polygon2 = [
      [0, 0],
      [1, 0],
      [0.5, Math.sqrt(3) / 2]
    ]
    const cov = translationCoverage(tri, tl)
    expect(cov.areaRatio).toBeCloseTo(0.5, 12)
    expect(cov.hasOverlaps).toBe(false)
    expect(cov.hasGaps).toBe(true)
    expect(cov.tiles).toBe(false)
    expect(cov.gaps.length).toBeGreaterThan(0)
    // due triangoli formano un rombo, che è una cella primitiva
    const rhomb: Polygon2 = [
      [0, 0],
      [1, 0],
      [1.5, Math.sqrt(3) / 2],
      [0.5, Math.sqrt(3) / 2]
    ]
    const ok = translationCoverage(rhomb, tl)
    expect(ok.tiles).toBe(true)
    expect(ok.gaps.length).toBe(0)
    expect(ok.overlaps.length).toBe(0)
  })

  it('«NaCl» 2D: il quadratino d×d copre metà del piano, la 2d×2d si sovrappone, la primitiva verde tassella', () => {
    const d = 1
    const lat: Lattice2D = { a1: [d, d], a2: [-d, d] } // quadrato di lato √2·d ruotato di 45°
    const small: Polygon2 = [
      [0, 0],
      [d, 0],
      [d, d],
      [0, d]
    ]
    const s = translationCoverage(small, lat)
    expect(s.areaRatio).toBeCloseTo(0.5, 12)
    expect(s.hasGaps).toBe(true)
    expect(s.hasOverlaps).toBe(false)
    const big: Polygon2 = [
      [0, 0],
      [2 * d, 0],
      [2 * d, 2 * d],
      [0, 2 * d]
    ]
    const b = translationCoverage(big, lat)
    expect(b.areaRatio).toBeCloseTo(2, 12) // area 4d² = 2(√2 d)²
    expect(b.hasOverlaps).toBe(true)
    expect(b.tiles).toBe(false)
    // la convenzionale 2d×2d tassella con il suo sottoreticolo di traslazioni (2d, 0), (0, 2d)
    const sub = translationCoverage(big, { a1: [2 * d, 0], a2: [0, 2 * d] })
    expect(sub.tiles).toBe(true)
    expect(sub.areaRatio).toBeCloseTo(1, 12)
    expect(sub.gaps.length).toBe(0)
    expect(sub.overlaps.length).toBe(0)
    const green: Polygon2 = [
      [0, 0],
      [d, d],
      [0, 2 * d],
      [-d, d]
    ]
    expect(translationCoverage(green, lat).tiles).toBe(true)
  })

  it('la cella di Wigner–Seitz tassella il piano', () => {
    const l = lattice2D(1, 1.3, 70 * DEG)
    expect(translationCoverage(wignerSeitz2D(l).polygon, l).tiles).toBe(true)
  })
})

describe('lattice — reticolo reciproco (r. 1817–2011)', () => {
  const a = 3.61

  it('aᵢ·bⱼ = 2πδᵢⱼ anche per celle oblique (r. 1828)', () => {
    const l: Lattice3D = { a1: [1.2, 0.1, -0.3], a2: [0.4, 2.1, 0.2], a3: [-0.5, 0.3, 1.7] }
    const m = dualityMatrix3D(l)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) expect(m[i][j]).toBeCloseTo(i === j ? 1 : 0, 12)
    const m2 = dualityMatrix2D(lattice2D(1, 0.98, 66 * DEG))
    expect(m2[0][0]).toBeCloseTo(1, 12)
    expect(m2[0][1]).toBeCloseTo(0, 12)
    expect(reciprocalCellVolume3D(l)).toBeCloseTo(TWO_PI ** 3 / cellVolume3D(l), 9)
  })

  it('FCC → BCC: bᵢ della tabella r. 1944–1958, volume 4(2π/a)³, BCC di lato 4π/a', () => {
    const b = reciprocalLattice3D(fccLattice(a))
    const s = TWO_PI / a
    expectVec(b.a1, [s, s, -s], 10)
    expectVec(b.a2, [-s, s, s], 10)
    expectVec(b.a3, [s, -s, s], 10)
    expect(cellVolume3D(b)).toBeCloseTo(4 * s ** 3, 8)
    const bcc = bccLattice((4 * Math.PI) / a)
    expectVec(b.a1, bcc.a1, 10)
    expectVec(b.a2, bcc.a2, 10)
    expectVec(b.a3, bcc.a3, 10)
  })

  it('BCC → FCC: bᵢ della tabella r. 1944–1958 (E23), volume 2(2π/a)³; SC → SC (2π/a)³', () => {
    const b = reciprocalLattice3D(bccLattice(a))
    const s = TWO_PI / a
    expectVec(b.a1, [s, s, 0], 10)
    expectVec(b.a2, [0, s, s], 10)
    expectVec(b.a3, [s, 0, s], 10)
    expect(reciprocalCellVolume3D(bccLattice(a))).toBeCloseTo(2 * s ** 3, 8)
    expect(reciprocalCellVolume3D(scLattice(a))).toBeCloseTo(s ** 3, 8)
  })

  it('rettangolare: b₁ = (2π/a)x̂, b₂ = (2π/b)ŷ; d₁₀ = a, d₂₀ = a/2, d₁₁ = ab/√(a²+b²) (r. 1867–1896)', () => {
    const l: Lattice2D = { a1: [3, 0], a2: [0, 2] }
    const b = reciprocalLattice2D(l)
    expectVec(b.a1, [TWO_PI / 3, 0], 12)
    expectVec(b.a2, [0, TWO_PI / 2], 12)
    expect(reciprocalCellArea2D(l)).toBeCloseTo((TWO_PI * TWO_PI) / 6, 10)
    expect(dSpacing2D(l, [1, 0])).toBeCloseTo(3, 12)
    expect(dSpacing2D(l, [2, 0])).toBeCloseTo(1.5, 12)
    expect(dSpacing2D(l, [1, 1])).toBeCloseTo(6 / Math.sqrt(13), 12)
  })

  it('G₁₂₀ = b₁ + 2b₂ è perpendicolare ai piani (120) anche se il reticolo è obliquo (r. 1986, fig. piani_G)', () => {
    const l = lattice2D(1, 1.1, 70 * DEG)
    const g = gVector2D(l, [1, 2])
    // il piano taglia gli assi in 2a₁ e a₂: il vettore a₂ − 2a₁ giace nel piano
    const inPlane: Vec2 = [l.a2[0] - 2 * l.a1[0], l.a2[1] - 2 * l.a1[1]]
    expect(dot2(g, inPlane)).toBeCloseTo(0, 12)
    // G₁₂ non è parallelo a [12] = a₁ + 2a₂
    const dir: Vec2 = [l.a1[0] + 2 * l.a2[0], l.a1[1] + 2 * l.a2[1]]
    expect(Math.abs(g[0] * dir[1] - g[1] * dir[0])).toBeGreaterThan(0.1)
  })

  it('cubico: d_hkl = a/√(h²+k²+l²) = 2π/|G|; (200) a metà spaziatura di (100) (r. 1338–1340)', () => {
    const cube = scLattice(a)
    expect(dSpacing3D(cube, [1, 1, 1])).toBeCloseTo(a / Math.sqrt(3), 12)
    expect(dSpacing3D(cube, [2, 0, 0])).toBeCloseTo(dSpacing3D(cube, [1, 0, 0]) / 2, 12)
    expect(norm3(gVector3D(cube, [1, 1, 0]))).toBeCloseTo((TWO_PI / a) * Math.SQRT2, 12)
  })
})

describe('lattice — vicini (tabella r. 848–873)', () => {
  const a = 2

  it('SC 6 a a e 12 a √2a; BCC 8 a √3a/2 e 6 a a; FCC 12 a a/√2 e 6 a a', () => {
    const sc = neighborShells3D(scLattice(a), 2)
    expect([sc[0].count, sc[1].count]).toEqual([6, 12])
    expect(sc[1].distance).toBeCloseTo(Math.SQRT2 * a, 12)
    const bcc = neighborShells3D(bccLattice(a), 2)
    expect([bcc[0].count, bcc[1].count]).toEqual([8, 6])
    expect(bcc[0].distance / a).toBeCloseTo(0.866, 3)
    const fcc = neighborShells3D(fccLattice(a), 2)
    expect([fcc[0].count, fcc[1].count]).toEqual([12, 6])
    expect(fcc[0].distance / a).toBeCloseTo(0.707, 3)
    expect(fcc[1].distance).toBeCloseTo(a, 12)
  })

  it('2D: quadrato 4 + 4, esagonale 6', () => {
    const q = neighborShells2D(lattice2D(1, 1, 90 * DEG), 2)
    expect([q[0].count, q[1].count]).toEqual([4, 4])
    expect(neighborShells2D(lattice2D(1, 1, 120 * DEG), 1)[0].count).toBe(6)
  })
})

describe('lattice — Wigner–Seitz (r. 392–431)', () => {
  it('2D obliquo: esagono di area Ω₂ (fig. ws2d); quadrato: quadrato', () => {
    const l = lattice2D(1, 1.25, 68 * DEG)
    const ws = wignerSeitz2D(l)
    expect(ws.polygon.length).toBe(6)
    expect(ws.edges.length).toBe(6)
    expect(ws.area).toBeCloseTo(cellArea2D(l), 10)
    const sq = wignerSeitz2D(lattice2D(2, 1, 90 * DEG))
    expect(sq.polygon.length).toBe(4)
    expect(sq.area).toBeCloseTo(4, 10)
  })

  it('3D: SC → cubo; FCC → dodecaedro rombico (12 rombi, a³/4); BCC → ottaedro troncato (8 esagoni + 6 quadrati, a³/2)', () => {
    const a = 3
    const sc = wignerSeitz3D(scLattice(a))
    expect(sc.faces.length).toBe(6)
    expect(sc.volume).toBeCloseTo(a ** 3, 9)
    const fcc = wignerSeitz3D(fccLattice(a))
    expect(fcc.faces.length).toBe(12)
    expect(fcc.faces.every((f) => f.vertices.length === 4)).toBe(true)
    expect(fcc.volume).toBeCloseTo(a ** 3 / 4, 9)
    expect(fcc.vertices.length).toBe(14)
    const bcc = wignerSeitz3D(bccLattice(a))
    expect(bcc.faces.length).toBe(14)
    const hexagons = bcc.faces.filter((f) => f.vertices.length === 6)
    const squares = bcc.faces.filter((f) => f.vertices.length === 4)
    expect(hexagons.length).toBe(8)
    expect(squares.length).toBe(6)
    // gli esagoni vengono dagli 8 primi vicini, i quadrati dai 6 secondi vicini
    hexagons.forEach((f) => expect(norm3(f.g as Vec3)).toBeCloseTo((Math.sqrt(3) * a) / 2, 9))
    squares.forEach((f) => expect(norm3(f.g as Vec3)).toBeCloseTo(a, 9))
    expect(bcc.volume).toBeCloseTo(a ** 3 / 2, 9)
    // la somma delle aree pesata dalla distanza dà il volume (controllo indipendente)
    const v = bcc.faces.reduce((s, f) => s + (f.area * f.offset) / 3, 0)
    expect(v).toBeCloseTo(a ** 3 / 2, 9)
  })

  it('1ª zona di Brillouin: FCC → ottaedro troncato di volume 4(2π/a)³, BCC → dodecaedro rombico (r. 2381–2389)', () => {
    const a = 4.05
    const zf = firstBrillouinZone3D(fccLattice(a))
    expect(zf.faces.length).toBe(14)
    expect(zf.volume).toBeCloseTo(4 * (TWO_PI / a) ** 3, 8)
    const zb = firstBrillouinZone3D(bccLattice(a))
    expect(zb.faces.length).toBe(12)
    expect(zb.volume).toBeCloseTo(2 * (TWO_PI / a) ** 3, 8)
  })

  it('punti notevoli del FCC: X al centro di un quadrato, L al centro di un esagono, W su un vertice', () => {
    const a = 5.43
    const zone = firstBrillouinZone3D(fccLattice(a))
    const pts = Object.fromEntries(fccBrillouinPoints(a).map((p) => [p.label, p.k]))
    const onFace = (k: Vec3, sides: number) =>
      zone.faces.some((f) => f.vertices.length === sides && Math.abs(dot3(f.normal, k) - f.offset) < 1e-9 && Math.abs(norm3(k) - f.offset) < 1e-9)
    expect(onFace(pts.X, 4)).toBe(true)
    expect(onFace(pts.L, 6)).toBe(true)
    expect(zone.vertices.some((v) => norm3([v[0] - pts.W[0], v[1] - pts.W[1], v[2] - pts.W[2]]) < 1e-9)).toBe(true)
    expect(fccBrillouinPath(a, 10).labels.map((l) => l.label)).toEqual(['L', 'Γ', 'X', 'W', 'K', 'Γ'])
  })
})

describe('lattice — zone di Brillouin 2D (r. 2310–2379, E33)', () => {
  const a = 2
  const recip: Lattice2D = { a1: [TWO_PI / a, 0], a2: [0, TWO_PI / a] }
  const k0 = Math.PI / a

  it('rette di Bragg dei primi e secondi vicini: k_x, k_y = ±π/a e ±k_x ± k_y = 2π/a (E33)', () => {
    const lines = braggLines2D(recip, Math.SQRT2 * k0 * 1.0001)
    expect(lines.length).toBe(8)
    expect(lines.slice(0, 4).every((l) => Math.abs(l.distance - k0) < 1e-12)).toBe(true)
    expect(braggPlaneSignedDistance2D([k0, 0.3], [2 * k0, 0])).toBeCloseTo(0, 12)
    expect(braggPlaneSignedDistance2D([1.2 * k0, 0.8 * k0], [2 * k0, 2 * k0])).toBeCloseTo(0, 12)
  })

  it('indice di zona in punti noti', () => {
    expect(brillouinZoneIndex2D(recip, [0, 0])).toBe(1)
    expect(brillouinZoneIndex2D(recip, [0.9 * k0, 0.9 * k0])).toBe(1)
    expect(brillouinZoneIndex2D(recip, [1.2 * k0, 0.5 * k0])).toBe(2)
    expect(brillouinZoneIndex2D(recip, [1.5 * k0, 0.9 * k0])).toBe(3)
  })

  it('1ª, 2ª e 3ª zona hanno la stessa area (2π/a)² (E33, r. 2372–2379)', () => {
    const zones = brillouinZones2D(recip, 4)
    zones.forEach((z) => expect(z.area).toBeCloseTo((TWO_PI / a) ** 2, 8))
    expect(zones[1].pieces.length).toBe(4) // i quattro triangoli
    expect(zones[2].pieces.length).toBe(8) // otto triangoli
    expect(firstBrillouinZone2D({ a1: [a, 0], a2: [0, a] }).area).toBeCloseTo((TWO_PI / a) ** 2, 10)
  })

  it('zone di un reticolo obliquo: aree uguali', () => {
    const r2 = reciprocalLattice2D(lattice2D(1, 0.98, 66 * DEG))
    const omega = cellArea2D(r2)
    brillouinZones2D(r2, 3).forEach((z) => expect(z.area / omega).toBeCloseTo(1, 8))
  })

  it("ripiegamento k′ = k − G (r. 2332) e frammenti della 2ª zona che ricoprono la 1ª", () => {
    const f = foldToFirstZone2D(recip, [1.2 * k0, 0.5 * k0])
    expectVec(f.k, [-0.8 * k0, 0.5 * k0], 12)
    expectVec(f.hk, [1, 0])
    const z2 = brillouinZones2D(recip, 2)[1]
    const folded = z2.pieces.flatMap((p) => foldPolygonToFirstZone2D(recip, p).map((x) => x.polygon))
    const total = folded.reduce((s, p) => s + polygonArea(p), 0)
    expect(total).toBeCloseTo((TWO_PI / a) ** 2, 8)
    let overlap = 0
    for (let i = 0; i < folded.length; i++)
      for (let j = i + 1; j < folded.length; j++) {
        const x = intersectConvexPolygons(folded[i], folded[j])
        if (x.length >= 3) overlap += polygonArea(x)
      }
    expect(overlap).toBeLessThan(1e-9)
    const ws = wignerSeitz2D(recip).polygon
    folded.forEach((p) => expect(polygonArea(intersectConvexPolygons(p, ws))).toBeCloseTo(polygonArea(p), 9))
  })
})
