import { describe, expect, it } from 'vitest'
import { fccReciprocalVectors, fccShellCounts } from './pseudopotential'
import { lattice2D, norm2, type Lattice2D, type Vec3 } from './lattice'
import { buildStructure, dSpacingCubic } from './structures'
import {
  ALUMINUM_FORM_FACTOR,
  ANODES,
  EWALD_EXPECTED_REFLECTIONS,
  MOSELEY_COEFF_EV,
  POWDER_PRESETS,
  aluminumFormFactor,
  anodeLine,
  braggAngle,
  braggOrders,
  characteristicLinesPresent,
  cubicAllowedN,
  cubicHklForN,
  dFromTwoTheta,
  ewaldDefaultTolerance,
  electronWavelength,
  ewald2D,
  gFromSinThetaOverLambda,
  hydrogenFormFactor,
  indexCubicPattern,
  isLatticeExtinction,
  latticeConstantError,
  latticeConstantFromPeak,
  latticeSum1D,
  laue2D,
  laueResidual2D,
  moseleyKalphaEnergyKeV,
  neutronWavelength,
  photonEnergyKeV,
  photonWavelength,
  powderPattern,
  powderPatternLines,
  powderPresetStructure,
  powderRings2D,
  reflectionIndices,
  reflectionStatus,
  relativeSpacingError,
  sin2ThetaCubic,
  sinThetaOverLambdaFromG,
  structureFactor,
  structureFactorOf,
  twoThetaCubic,
  twoThetaFromD,
  waveNumber,
  xrayTubeMinWavelength,
  type PowderPeak
} from './diffraction'

const DEG = Math.PI / 180
const TWO_PI = 2 * Math.PI
const CU_KA1 = 1.5406

const deg = (rad: number | null): number => (rad as number) / DEG
const peakOf = (peaks: readonly PowderPeak[], hkl: Vec3): PowderPeak | undefined =>
  peaks.find((p) => p.families.some((f) => f.hkl[0] === hkl[0] && f.hkl[1] === hkl[1] && f.hkl[2] === hkl[2]))

describe('diffraction — sonde (r. 1408–1440)', () => {
  it('fotoni: 1 Å ↔ 12,4 keV (r. 1410)', () => {
    expect(photonEnergyKeV(1)).toBeCloseTo(12.4, 1)
    expect(photonWavelength(12.4)).toBeCloseTo(1, 3)
    expect(photonWavelength(photonEnergyKeV(1.7))).toBeCloseTo(1.7, 12)
    expect(() => photonWavelength(0)).toThrow(RangeError)
  })

  it('neutroni: λ ≃ 0,286/√E, con 0,01 eV circa 2,9 Å (r. 1416–1417)', () => {
    expect(neutronWavelength(1)).toBeCloseTo(0.286, 3)
    expect(neutronWavelength(0.01)).toBeCloseTo(2.9, 1)
  })

  it('elettroni: 12,3/√E (r. 1419); a 200 kV 0,00251 nm relativistico, 0,00274 nm senza correzione (r. 1434–1437)', () => {
    expect(electronWavelength(100, false) * 10).toBeCloseTo(12.3, 1)
    expect(electronWavelength(100)).toBeCloseTo(1.2, 1)
    expect(electronWavelength(200e3)).toBeCloseTo(0.0251, 4)
    expect(electronWavelength(200e3, false)).toBeCloseTo(0.0274, 4)
  })
})

describe('diffraction — tubo a raggi X (r. 1466–1556)', () => {
  it('λ_min ≃ 12,4/V: 0,25 Å a 50 kV, 0,50 Å a 25 kV (r. 1546), 0,413 Å a 30 kV (E19 r. 3378)', () => {
    expect(xrayTubeMinWavelength(50)).toBeCloseTo(0.25, 2)
    expect(xrayTubeMinWavelength(25)).toBeCloseTo(0.5, 2)
    expect(xrayTubeMinWavelength(30)).toBeCloseTo(0.413, 3)
  })

  it('Moseley 10,2 eV·(Z−1)²: Cu 8,0 keV, Mo 17,1 keV (r. 1503–1509, E19)', () => {
    expect(MOSELEY_COEFF_EV).toBe(10.2)
    expect(moseleyKalphaEnergyKeV(29)).toBeCloseTo(8.0, 1)
    expect(moseleyKalphaEnergyKeV(42)).toBeCloseTo(17.1, 1)
  })

  it('righe della tabella r. 1528–1540: energie 8,05 / 8,03 / 8,91 keV (Cu) e 17,48 / 17,37 / 19,61 keV (Mo)', () => {
    expect(anodeLine('Cu', 'Ka1').energyKeV).toBeCloseTo(8.05, 2)
    expect(anodeLine('Cu', 'Ka2').energyKeV).toBeCloseTo(8.03, 2)
    expect(anodeLine('Cu', 'Kb').energyKeV).toBeCloseTo(8.91, 2)
    expect(anodeLine('Mo', 'Ka1').energyKeV).toBeCloseTo(17.48, 2)
    expect(anodeLine('Mo', 'Ka2').energyKeV).toBeCloseTo(17.37, 2)
    expect(anodeLine('Mo', 'Kb').energyKeV).toBeCloseTo(19.61, 2)
    expect(ANODES.Cu.lines.map((l) => l.relativeIntensity)).toEqual([100, 50, 20])
  })

  it('righe solo sopra la soglia K del Cu (8,98 keV): no a 8 e 8,5 kV, sì a 30 kV; Mo: soglia non data (r. 1547–1554, E19)', () => {
    expect(characteristicLinesPresent('Cu', 8)).toBe(false)
    expect(characteristicLinesPresent('Cu', 8.5)).toBe(false)
    expect(characteristicLinesPresent('Cu', 30)).toBe(true)
    expect(characteristicLinesPresent('Mo', 30)).toBeNull()
  })
})

describe('diffraction — legge di Bragg (r. 1649–1760)', () => {
  it('NaCl (200), d = 2,82 Å, λ = 1,54 Å: θ 15,9°, 33,1°, ≈ 55°, niente 4° ordine (r. 1754–1758, E15)', () => {
    // sinθ = 0,273 come nella dispensa; θ = arcsin(0,273) = 15,85°. La dispensa scrive 15,9°:
    // doppio arrotondamento (15,846° → 15,85° → 15,9°)
    expect(Math.sin(braggAngle(2.82, 1.54, 1) as number)).toBeCloseTo(0.273, 3)
    expect(deg(braggAngle(2.82, 1.54, 1))).toBeCloseTo(15.85, 2)
    expect(deg(braggAngle(2.82, 1.54, 2))).toBeCloseTo(33.1, 1)
    expect(deg(braggAngle(2.82, 1.54, 3))).toBeCloseTo(55, 0)
    expect(braggAngle(2.82, 1.54, 4)).toBeNull()
    expect(braggOrders(2.82, 1.54).map((o) => o.n)).toEqual([1, 2, 3])
  })

  it('ordine n su (hkl) = primo ordine su (nh nk nl) (r. 1734–1747)', () => {
    expect(reflectionIndices([2, 0, 0], 2)).toEqual([4, 0, 0])
    const a = 5.64
    expect(braggAngle(dSpacingCubic(a, [2, 0, 0]), 1.54, 2)).toBeCloseTo(braggAngle(dSpacingCubic(a, [4, 0, 0]), 1.54, 1) as number, 12)
  })

  it('2θ ↔ d e |k| = 2π/λ', () => {
    expect(dFromTwoTheta(twoThetaFromD(2.3, CU_KA1) as number, CU_KA1)).toBeCloseTo(2.3, 12)
    expect(twoThetaFromD(0.7, CU_KA1)).toBeNull()
    expect(waveNumber(1)).toBeCloseTo(TWO_PI, 12)
  })
})

describe('diffraction — Laue ed Ewald 2D (r. 2186–2298, 2391–2440)', () => {
  const a = 2
  const recip: Lattice2D = { a1: [TWO_PI / a, 0], a2: [0, TWO_PI / a] }

  it('condizione di Laue 2k·G + G² = 0 ⇔ |k + G| = |k|', () => {
    expect(laueResidual2D([-1, 0.3], [2, 0])).toBeCloseTo(0, 12)
    expect(laueResidual2D([1, 0], [2, 0])).toBeCloseTo(8, 12)
  })

  it('Ewald: centro in −k, raggio 2π/λ; un G costruito sulla circonferenza è trovato con 2θ di Bragg', () => {
    const b = TWO_PI / a
    const lambda = 1.2
    const k = TWO_PI / lambda
    // G = (−b, 0) è sulla sfera se k_x = b/2
    const incidentAngle = Math.acos(b / 2 / k)
    const e = ewald2D({ recip, lambda, incidentAngle, tolerance: 1e-9 })
    expect(e.radius).toBeCloseTo(k, 12)
    expect(e.reachRadius).toBeCloseTo(2 * k, 12)
    expect(e.center[0]).toBeCloseTo(-e.k[0], 12)
    const r = e.reflections.find((x) => x.hk[0] === -1 && x.hk[1] === 0)
    expect(r).toBeDefined()
    expect(norm2(r!.kPrime)).toBeCloseTo(k, 9)
    expect(r!.twoTheta).toBeCloseTo(2 * Math.asin((lambda * b) / (4 * Math.PI)), 9)
    e.points.forEach((p) => expect(norm2(p.g)).toBeLessThanOrEqual(2 * k * (1 + 1e-12)))
  })

  it('Ewald, tolleranza di default (0,25 riflessi attesi): con λ = 0,3 Å e a = 4 Å, cristallo fermo, di solito nessun riflesso (r. 2266–2267, 2293–2294)', () => {
    const sq: Lattice2D = { a1: [TWO_PI / 4, 0], a2: [0, TWO_PI / 4] }
    expect(EWALD_EXPECTED_REFLECTIONS).toBe(0.25)
    expect(ewaldDefaultTolerance(sq, 0.3)).toBeCloseTo((0.25 * (TWO_PI / 4) ** 2) / (4 * Math.PI * (TWO_PI / 0.3)), 12)
    for (const lambda of [0.3, 1.5406]) {
      let total = 0
      let none = 0
      const angles = 90
      for (let i = 0; i < angles; i++) {
        const e = ewald2D({ recip: sq, lambda, incidentAngle: 0.3, crystalRotation: 0.0123 + (i * Math.PI) / (2 * angles) })
        total += e.reflections.length
        if (e.reflections.length === 0) none++
      }
      expect(total / angles).toBeLessThan(0.6)
      expect(none / angles).toBeGreaterThan(0.6)
    }
    // la vecchia tolleranza (1 % di k) ne accendeva decine
    const k = TWO_PI / 0.3
    const old = ewald2D({ recip: sq, lambda: 0.3, incidentAngle: 0.3, crystalRotation: 0.0123, tolerance: 0.01 * k })
    expect(old.reflections.length).toBeGreaterThan(10)
  })

  it('Ewald con il cristallo ruotato: le riflessioni restano sulla circonferenza', () => {
    const e = ewald2D({ recip, lambda: 0.9, incidentAngle: 0.2, crystalRotation: 0.37, tolerance: 0.05 })
    e.reflections.forEach((r) => expect(Math.abs(norm2(r.kPrime) - e.radius)).toBeLessThanOrEqual(0.05 + 1e-12))
  })

  it('Laue: ogni G trova la sua λ nello spettro, con 2k·G + G² = 0', () => {
    const refl = laue2D({ recip, lambdaMin: 0.5, lambdaMax: 2, incidentAngle: 0.3 })
    expect(refl.length).toBeGreaterThan(0)
    for (const r of refl) {
      expect(r.lambda).toBeGreaterThanOrEqual(0.5 * (1 - 1e-12))
      expect(r.lambda).toBeLessThanOrEqual(2 * (1 + 1e-12))
      const k: [number, number] = [(TWO_PI / r.lambda) * Math.cos(0.3), (TWO_PI / r.lambda) * Math.sin(0.3)]
      expect(laueResidual2D(k, r.g) / norm2(r.g) ** 2).toBeCloseTo(0, 9)
      expect(r.twoTheta).toBeCloseTo(2 * Math.asin((r.lambda * norm2(r.g)) / (4 * Math.PI)), 9)
    }
    expect(() => laue2D({ recip, lambdaMin: 2, lambdaMax: 1, incidentAngle: 0 })).toThrow(RangeError)
  })

  it('polveri 2D: anelli |G| ≤ 4π/λ; quadrato con λ = a/2: N = h² + k² ≤ 16, senza 3, 6, 7, 11, 12, 14, 15', () => {
    const rings = powderRings2D(recip, a / 2)
    expect(rings.map((r) => Math.round((r.g / (TWO_PI / a)) ** 2))).toEqual([1, 2, 4, 5, 8, 9, 10, 13, 16])
    expect(rings[0].members.length).toBe(4)
    expect(rings[0].d).toBeCloseTo(a, 12)
    expect(deg(rings[0].twoTheta)).toBeCloseTo(2 * Math.asin(0.25) / DEG, 10)
    const obl = powderRings2D(lattice2D(1, 1.3, 70 * DEG) as Lattice2D, 1)
    obl.forEach((r) => expect(r.members.length % 2).toBe(0)) // G e −G stanno sempre sullo stesso anello
  })
})

describe('diffraction — somma reticolare (E28, r. 3446–3452)', () => {
  it('N = 10: 100 al picco, ≈ 41 a Ka = 2π(1 + 1/20), 0 a Ka = 2π(1 + 1/10)', () => {
    expect(latticeSum1D(10, TWO_PI)).toBeCloseTo(100, 9)
    expect(latticeSum1D(10, TWO_PI * (1 + 1 / 20))).toBeCloseTo(41, 0)
    expect(latticeSum1D(10, TWO_PI * (1 + 1 / 10))).toBeCloseTo(0, 9)
    expect(latticeSum1D(10, TWO_PI + 1e-9)).toBeCloseTo(100, 6)
    expect(() => latticeSum1D(0, 1)).toThrow(RangeError)
  })
})

describe('diffraction — fattore di struttura (r. 2486–2704)', () => {
  it('somma dei fasori testa-coda, segno e^{−iG·r} (r. 2486)', () => {
    const s = structureFactor(
      [
        { frac: [0, 0, 0], f: 1 },
        { frac: [0.25, 0, 0], f: 2 }
      ],
      [1, 0, 0]
    )
    expect(s.re).toBeCloseTo(1, 12)
    expect(s.im).toBeCloseTo(-2, 12) // 2e^{−iπ/2} = −2i
    expect(s.path.length).toBe(3)
    expect(s.path[2][0]).toBeCloseTo(s.re, 12)
    expect(s.abs2).toBeCloseTo(5, 12)
  })

  it('BCC e FCC di atomi uguali (E18): BCC vede 110 e 200, FCC vede 111 e 200', () => {
    const bcc = buildStructure('bcc', 1)
    const fcc = buildStructure('fcc', 1)
    const list: Vec3[] = [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [2, 0, 0]
    ]
    expect(list.map((h) => reflectionStatus(bcc, h))).toEqual(['extinct', 'allowed', 'extinct', 'allowed'])
    expect(list.map((h) => reflectionStatus(fcc, h))).toEqual(['extinct', 'extinct', 'allowed', 'allowed'])
    expect(structureFactorOf(fcc, [1, 1, 1]).abs2).toBeCloseTo(16, 12)
    expect(structureFactorOf(bcc, [1, 1, 0]).abs2).toBeCloseTo(4, 12)
  })

  it('estinzioni del reticolo FCC = indici misti, come fccReciprocalVectors di pseudopotential.ts', () => {
    const fcc = buildStructure('nacl', 5.64)
    const unmixed = new Set(fccReciprocalVectors(12).map((g) => `${g.h},${g.k},${g.l}`))
    for (let h = -3; h <= 3; h++)
      for (let k = -3; k <= 3; k++)
        for (let l = -3; l <= 3; l++) {
          if (h * h + k * k + l * l === 0 || h * h + k * k + l * l > 12) continue
          expect(isLatticeExtinction(fcc, [h, k, l])).toBe(!unmixed.has(`${h},${k},${l}`))
        }
  })

  it('diamante: 8f, 4f(1 ± i), 0 (r. 2580–2620, E30): |S|² = 64f²cos²(π(h+k+l)/4) su tutti i G del FCC', () => {
    const d = buildStructure('diamond', 5.43)
    expect(structureFactorOf(d, [2, 2, 0]).re).toBeCloseTo(8, 12)
    const s111 = structureFactorOf(d, [1, 1, 1])
    expect(Math.abs(s111.re)).toBeCloseTo(4, 12)
    expect(Math.abs(s111.im)).toBeCloseTo(4, 12)
    expect(s111.abs2).toBeCloseTo(32, 12)
    expect(structureFactorOf(d, [2, 0, 0]).abs2).toBeCloseTo(0, 12)
    expect(structureFactorOf(d, [2, 2, 2]).abs2).toBeCloseTo(0, 12)
    for (const g of fccReciprocalVectors(27)) {
      if (g.gSq === 0) continue
      const ref = 64 * Math.cos((Math.PI * (g.h + g.k + g.l)) / 4) ** 2
      expect(structureFactorOf(d, [g.h, g.k, g.l]).abs2).toBeCloseTo(ref, 9)
    }
  })

  it('zincoblenda (r. 2620–2632, E30): 16(f_A + f_B)², 16(f_A² + f_B²), 16(f_A − f_B)² (deboli)', () => {
    const z = buildStructure('zincblende', 5.41)
    const ff = { Zn: 30, S: 16 }
    expect(structureFactorOf(z, [2, 2, 0], ff).abs2).toBeCloseTo(16 * 46 ** 2, 8)
    expect(structureFactorOf(z, [1, 1, 1], ff).abs2).toBeCloseTo(16 * (30 ** 2 + 16 ** 2), 8)
    expect(structureFactorOf(z, [2, 0, 0], ff).abs2).toBeCloseTo(16 * 14 ** 2, 8)
    expect(reflectionStatus(z, [2, 0, 0])).toBe('weak')
    expect(reflectionStatus(z, [1, 0, 0])).toBe('extinct')
    expect(reflectionStatus(buildStructure('diamond', 5.43), [2, 0, 0])).toBe('extinct')
  })

  it('NaCl/KCl (r. 2651–2680): 4(f_Na ± f_Cl); (111) debole perché ∝ (f_A − f_B)², (110) sempre estinto', () => {
    const nacl = buildStructure('nacl', 5.64)
    const ff = { Na: 10, Cl: 18 }
    expect(structureFactorOf(nacl, [2, 0, 0], ff).re).toBeCloseTo(4 * 28, 9)
    expect(Math.abs(structureFactorOf(nacl, [1, 1, 1], ff).re)).toBeCloseTo(4 * 8, 9)
    expect(reflectionStatus(nacl, [1, 1, 1])).toBe('weak')
    expect(reflectionStatus(nacl, [1, 1, 0])).toBe('extinct')
    const kcl = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'KCl')!)
    expect(structureFactorOf(kcl, [1, 1, 1], { K: 18, Cl: 18 }).abs2).toBeCloseTo(0, 9)
  })

  it('CsCl e CsI (r. 2633–2650): f_Cs ± f_X; somma dispari debole, mai estinta', () => {
    const cscl = buildStructure('cscl', 4.11)
    expect(structureFactorOf(cscl, [1, 0, 0], { Cs: 54, Cl: 18 }).re).toBeCloseTo(36, 9)
    expect(structureFactorOf(cscl, [1, 1, 0], { Cs: 54, Cl: 18 }).re).toBeCloseTo(72, 9)
    expect(reflectionStatus(cscl, [1, 0, 0])).toBe('weak')
    expect(reflectionStatus(cscl, [1, 1, 0])).toBe('allowed')
    const csi = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'CsI')!)
    const pk = powderPattern(csi, { lambda: CU_KA1, formFactors: { Cs: 54, I: 54 } })
    expect(peakOf(pk, [1, 0, 0])?.status).toBe('weak')
    expect(peakOf(pk, [1, 0, 0])?.intensity).toBeCloseTo(0, 9)
  })

  it('HCP (E32, r. 3490–3497): |S|²/f² = 0, 4, 1, 3, 4 per (001), (002), (100), (101), (110)', () => {
    const h = buildStructure('hcp', 3.21, { c: 5.21 })
    const list: Vec3[] = [
      [0, 0, 1],
      [0, 0, 2],
      [1, 0, 0],
      [1, 0, 1],
      [1, 1, 0]
    ]
    const v = list.map((x) => structureFactorOf(h, x).abs2)
    ;[0, 4, 1, 3, 4].forEach((ref, i) => expect(v[i]).toBeCloseTo(ref, 10))
    expect(reflectionStatus(h, [0, 0, 1])).toBe('extinct')
    expect(reflectionStatus(h, [1, 1, 1])).toBe('extinct') // 2h + k = 3, l dispari (tabella r. 2701)
    expect(reflectionStatus(h, [1, 0, 2])).toBe('allowed')
    expect(isLatticeExtinction(h, [0, 0, 1])).toBe(false)
  })

  it('valori di N permessi (r. 2852–2859): SC senza 7, BCC pari, FCC 3,4,8,11,12…, diamante 3,8,11,16…', () => {
    expect(cubicAllowedN('sc', 9)).toEqual([1, 2, 3, 4, 5, 6, 8, 9])
    expect(cubicAllowedN('bcc', 16)).toEqual([2, 4, 6, 8, 10, 12, 14, 16])
    expect(cubicAllowedN('fcc', 20)).toEqual([3, 4, 8, 11, 12, 16, 19, 20])
    expect(cubicAllowedN('diamond', 27)).toEqual([3, 8, 11, 16, 19, 24, 27])
    expect(cubicHklForN(27)).toEqual([
      [5, 1, 1],
      [3, 3, 3]
    ])
    expect(cubicHklForN(7)).toEqual([])
  })
})

describe('diffraction — fattore di forma (r. 2727–2794, E29)', () => {
  it('G = 4π sinθ/λ', () => {
    expect(gFromSinThetaOverLambda(0.5)).toBeCloseTo(TWO_PI, 12)
    expect(sinThetaOverLambdaFromG(TWO_PI)).toBeCloseTo(0.5, 12)
  })

  it('idrogeno: f(0) = 1, f ≃ 0,07 a sinθ/λ = 0,5 Å⁻¹ (E29 r. 3453–3461)', () => {
    expect(hydrogenFormFactor(0)).toBe(1)
    expect(hydrogenFormFactor(gFromSinThetaOverLambda(0.5))).toBeCloseTo(0.07, 2)
  })

  it('Al: f(0) = 13; i punti dei riflessi della figura fattore_forma_al (111 … 511) sono riprodotti entro 0,03', () => {
    expect(ALUMINUM_FORM_FACTOR.fromFigure).toBe(true)
    expect(aluminumFormFactor(0)).toBe(13)
    // marcatori della figura: x = 11,25·sinθ/λ, y = 0,3·f (figs/fattore_forma_al.tex), a = 4,05 Å
    const marks: [number, number][] = [
      [3, 2.687],
      [4, 2.553],
      [8, 2.195],
      [11, 1.997],
      [12, 1.938],
      [16, 1.728],
      [19, 1.593],
      [20, 1.552],
      [24, 1.403],
      [27, 1.306]
    ]
    for (const [n, y] of marks) {
      expect(Math.abs((aluminumFormFactor(Math.sqrt(n) / (2 * 4.05)) as number) - y / 0.3)).toBeLessThan(0.03)
    }
    // «al riflesso (511) si è già scesi sotto 5» (r. 2768)
    expect(aluminumFormFactor(Math.sqrt(27) / 8.1) as number).toBeLessThan(5)
    expect(aluminumFormFactor(0.8)).toBeCloseTo(3.2, 1)
    expect(aluminumFormFactor(0.81)).toBeNull()
    expect(aluminumFormFactor(-0.1)).toBeNull()
  })

  it('Al: monotona decrescente su tutto l’intervallo', () => {
    let prev = Infinity
    for (let s = 0; s <= 0.8; s += 0.005) {
      const f = aluminumFormFactor(s) as number
      expect(f).toBeLessThanOrEqual(prev + 1e-12)
      prev = f
    }
  })
})

describe('diffraction — polveri: silicio (r. 2873–2893, E21 r. 3394–3398)', () => {
  const si = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'Si')!)
  const peaks = powderPattern(si, { lambda: CU_KA1 })

  it('111 a 28,4° (d 3,136, sinθ 0,2457), 220 a 47,3° (1,920, 0,4012), 311 a 56,1° (1,638, 0,4704)', () => {
    const p111 = peakOf(peaks, [1, 1, 1])!
    expect(deg(p111.twoTheta)).toBeCloseTo(28.4, 1)
    expect(p111.d).toBeCloseTo(3.136, 3)
    expect(p111.sinTheta).toBeCloseTo(0.2457, 4)
    const p220 = peakOf(peaks, [2, 2, 0])!
    expect(deg(p220.twoTheta)).toBeCloseTo(47.3, 1)
    expect(p220.d).toBeCloseTo(1.92, 3)
    expect(p220.sinTheta).toBeCloseTo(0.4012, 4)
    const p311 = peakOf(peaks, [3, 1, 1])!
    expect(deg(p311.twoTheta)).toBeCloseTo(56.1, 1)
    expect(p311.d).toBeCloseTo(1.638, 3)
    expect(p311.sinTheta).toBeCloseTo(0.4704, 4)
    expect(deg(peakOf(peaks, [4, 0, 0])!.twoTheta)).toBeCloseTo(69.1, 1)
    expect(deg(peakOf(peaks, [4, 4, 4])!.twoTheta)).toBeCloseTo(158.6, 1)
  })

  it('200 (33,0°), 222 (58,9°), 420, 600/442, 622 estinti dalla base; 511/333 nello stesso picco (N = 27)', () => {
    expect(deg(peakOf(peaks, [2, 0, 0])!.twoTheta)).toBeCloseTo(33.0, 1)
    expect(deg(peakOf(peaks, [2, 2, 2])!.twoTheta)).toBeCloseTo(58.9, 1)
    for (const h of [
      [2, 0, 0],
      [2, 2, 2],
      [4, 2, 0],
      [6, 0, 0],
      [6, 2, 2]
    ] as Vec3[])
      expect(peakOf(peaks, h)?.status).toBe('extinct')
    const p600 = peakOf(peaks, [6, 0, 0])!
    expect(p600.families.length).toBe(2) // 600 e 442
    const p511 = peakOf(peaks, [5, 1, 1])!
    expect(p511.n).toBe(27)
    expect(p511.families.map((f) => f.hkl)).toEqual([
      [5, 1, 1],
      [3, 3, 3]
    ])
    expect(p511.multiplicity).toBe(24 + 8)
    // con 'observed' spariscono, e nessun picco a indici misti
    const obs = powderPattern(si, { lambda: CU_KA1, include: 'observed' })
    expect(peakOf(obs, [2, 0, 0])).toBeUndefined()
    expect(obs.map((p) => p.n)).toEqual([3, 8, 11, 16, 19, 24, 27, 32, 35, 40, 43, 48])
  })

  it('Kβ: 111β a 25,7° e 220β a 42,5° (r. 2888–2890), intensità × 20/100', () => {
    const lines = powderPatternLines(si, [
      { id: 'Ka1', lambda: CU_KA1, weight: 100 },
      { id: 'Kb', lambda: anodeLine('Cu', 'Kb').lambda, weight: 20 }
    ])
    const kb = lines.filter((p) => p.line === 'Kb')
    expect(deg(peakOf(kb, [1, 1, 1])!.twoTheta)).toBeCloseTo(25.7, 1)
    expect(deg(peakOf(kb, [2, 2, 0])!.twoTheta)).toBeCloseTo(42.5, 1)
    expect(peakOf(kb, [1, 1, 1])!.intensity).toBeCloseTo(0.2 * peakOf(peaks, [1, 1, 1])!.intensity, 9)
    for (let i = 1; i < lines.length; i++) expect(lines[i].twoTheta).toBeGreaterThanOrEqual(lines[i - 1].twoTheta)
  })

  it('molteplicità di polvere = numero di G del FCC per guscio (fccShellCounts di pseudopotential.ts)', () => {
    const fcc = buildStructure('fcc', 4)
    const all = powderPattern(fcc, { lambda: 0.5 })
    for (const [n, count] of fccShellCounts(27)) {
      if (n === 0) continue
      expect(all.find((p) => p.n === n)?.multiplicity).toBe(count)
    }
  })
})

describe('diffraction — polveri: alluminio, tungsteno, magnesio, NaCl, KBr', () => {
  it('Al, a = 4,0496 Å: 2θ = 38,47 … 116,57° (r. 2909–2917) entro 0,005°', () => {
    const ref: [number, number][] = [
      [3, 38.47],
      [4, 44.72],
      [8, 65.1],
      [11, 78.23],
      [12, 82.44],
      [16, 99.08],
      [19, 112.02],
      [20, 116.57]
    ]
    for (const [n, t] of ref) expect(deg(twoThetaCubic(CU_KA1, 4.0496, n))).toBeCloseTo(t, 2)
    const al = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'Al')!)
    const pk = powderPattern(al, { lambda: CU_KA1, include: 'observed', formFactors: POWDER_PRESETS.find((p) => p.id === 'Al')!.formFactors })
    ref.forEach(([, t], i) => expect(deg(pk[i].twoTheta)).toBeCloseTo(t, 2))
    // FCC: S = 4f, intensità 16f²·molteplicità con f della figura a sinθ/λ = 1/2d
    const p111 = pk[0]
    const f = aluminumFormFactor(1 / (2 * p111.d)) as number
    expect(p111.intensity).toBeCloseTo(16 * f * f * 8, 6)
  })

  it('indicizzazione dell’Al (r. 2864–2871): sin²θ 0,1085 … 0,4342, rapporti ×3 = 3:4:8:11:12, FCC, a = 4,050 Å', () => {
    const ix = indexCubicPattern([38.47, 44.72, 65.1, 78.23, 82.44].map((x) => x * DEG), CU_KA1)
    ;[0.1085, 0.1447, 0.2895, 0.398, 0.4342].forEach((s, i) => expect(ix.sin2Theta[i]).toBeCloseTo(s, 4))
    ;[3, 4, 8, 11, 12].forEach((n, i) => expect(3 * ix.ratios[i]).toBeCloseTo(n, 2))
    expect(ix.best.kind).toBe('fcc')
    expect(ix.best.n).toEqual([3, 4, 8, 11, 12])
    expect(ix.best.hkl[3]).toEqual([3, 1, 1])
    expect(ix.best.a).toBeCloseTo(4.05, 3)
    expect(ix.consistent).toEqual(['fcc'])
    expect(latticeConstantFromPeak(CU_KA1, 3, 19.235 * DEG)).toBeCloseTo(4.05, 2)
  })

  it('E27 (r. 3439–3443): N ≤ 27,6, al massimo 10 picchi, l’ultimo (511/333) a 162,5°, d_min = 0,77 Å', () => {
    const a = 4.0495
    expect((2 * a / CU_KA1) ** 2).toBeCloseTo(27.6, 1)
    const allowed = cubicAllowedN('fcc', Math.floor((2 * a / CU_KA1) ** 2))
    expect(allowed).toEqual([3, 4, 8, 11, 12, 16, 19, 20, 24, 27])
    expect(deg(twoThetaCubic(CU_KA1, a, 27))).toBeCloseTo(162.5, 1)
    expect(twoThetaCubic(CU_KA1, a, 28)).toBeNull()
    const pk = powderPattern(buildStructure('fcc', a), { lambda: CU_KA1, include: 'observed' })
    expect(pk.length).toBe(10)
    expect(CU_KA1 / 2).toBeCloseTo(0.77, 2)
  })

  it('W (E25, r. 3210 e 3426–3430): sin²θ 0,1185 … 0,8293 come 1:…:7, BCC, a = 3,165 Å', () => {
    const tt = [40.27, 58.26, 73.19, 87.0, 100.64, 114.94, 131.19]
    const ix = indexCubicPattern(tt.map((x) => x * DEG), CU_KA1)
    ;[0.1185, 0.237, 0.3554, 0.4738, 0.5923, 0.7108, 0.8293].forEach((s, i) => expect(ix.sin2Theta[i]).toBeCloseTo(s, 4))
    ix.ratios.forEach((r, i) => expect(r).toBeCloseTo(i + 1, 2))
    expect(ix.best.kind).toBe('bcc')
    expect(ix.best.hkl[6]).toEqual([3, 2, 1])
    expect(ix.best.a).toBeCloseTo(3.165, 3)
    expect(ix.consistent).not.toContain('sc') // il 7° picco esclude il SC
    // il preset W riproduce gli angoli
    const w = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'W')!)
    const pk = powderPattern(w, { lambda: CU_KA1, include: 'observed' })
    tt.forEach((t, i) => expect(deg(pk[i].twoTheta)).toBeCloseTo(t, 2)) // angoli di E25 (r. 3211–3212)
  })

  it('Mg (E26, r. 3432–3437): 100 a 32,2°, 002 a 34,4°, 101 a 36,6°; (001) assente', () => {
    const mg = powderPresetStructure(POWDER_PRESETS.find((p) => p.id === 'Mg')!)
    const obs = powderPattern(mg, { lambda: CU_KA1, include: 'observed' })
    expect(obs.slice(0, 3).map((p) => p.hkl)).toEqual([
      [1, 0, 0],
      [0, 0, 2],
      [1, 0, 1]
    ])
    ;[32.2, 34.4, 36.6].forEach((t, i) => expect(deg(obs[i].twoTheta)).toBeCloseTo(t, 1))
    expect(obs[0].d).toBeCloseTo(2.78, 3)
    expect(obs[1].d).toBeCloseTo(2.605, 3)
    expect(obs[2].d).toBeCloseTo(2.453, 3)
    expect(obs[0].multiplicity).toBe(6)
    expect(obs[1].multiplicity).toBe(2)
    expect(obs[2].multiplicity).toBe(12)
    expect(peakOf(powderPattern(mg, { lambda: CU_KA1 }), [0, 0, 1])?.status).toBe('extinct')
    expect(obs.every((p) => p.n === undefined)).toBe(true)
  })

  it('NaCl con a = 5,64 Å (E24 r. 3423): 111 a 27,4°, 200 a 31,7°, 220 a 45,45° (≈ 45,5°); 111 debole ma presente', () => {
    const p = POWDER_PRESETS.find((x) => x.id === 'NaCl')!
    const pk = powderPattern(powderPresetStructure(p), { lambda: CU_KA1, formFactors: p.formFactors, include: 'observed' })
    expect(deg(peakOf(pk, [1, 1, 1])!.twoTheta)).toBeCloseTo(27.4, 1)
    expect(deg(peakOf(pk, [2, 0, 0])!.twoTheta)).toBeCloseTo(31.7, 1)
    // 45,45° (r. 2928), che E24 arrotonda a 45,5°
    expect(deg(peakOf(pk, [2, 2, 0])!.twoTheta)).toBeCloseTo(45.45, 2)
    expect(peakOf(pk, [1, 1, 1])!.status).toBe('weak')
    expect(peakOf(pk, [1, 1, 1])!.abs2).toBeCloseTo(16 * 8 ** 2, 9)
    expect(peakOf(pk, [1, 1, 0])).toBeUndefined()
  })

  it('KBr (E31 r. 3469–3487): d 3,81 / 3,30 / 2,33 Å; con Mo Kα 2θ 10,7°, 12,3°, 17,5°; (100) estinto dal FCC', () => {
    const p = POWDER_PRESETS.find((x) => x.id === 'KBr')!
    const kbr = powderPresetStructure(p)
    const hkls: Vec3[] = [
      [1, 1, 1],
      [2, 0, 0],
      [2, 2, 0]
    ]
    ;[3.81, 3.3, 2.33].forEach((d, i) => expect(dSpacingCubic(p.a, hkls[i])).toBeCloseTo(d, 2))
    const mo = anodeLine('Mo', 'Ka1').lambda
    ;[10.7, 12.3, 17.5].forEach((t, i) => expect(deg(twoThetaFromD(dSpacingCubic(p.a, hkls[i]), mo))).toBeCloseTo(t, 1))
    expect(isLatticeExtinction(kbr, [1, 0, 0])).toBe(true)
    const pk = powderPattern(kbr, { lambda: mo, formFactors: p.formFactors })
    expect(peakOf(pk, [1, 1, 1])!.abs2).toBeCloseTo(16 * 18 ** 2, 9) // (f_Br − f_K)²
    expect(peakOf(pk, [2, 0, 0])!.abs2).toBeCloseTo(16 * 54 ** 2, 9)
  })

  it('Al con il Mo Kα1: i picchi oltre sinθ/λ = 0,8 Å⁻¹ (fuori dalla figura) sono esclusi o marcati, mai NaN', () => {
    const p = POWDER_PRESETS.find((x) => x.id === 'Al')!
    const al = powderPresetStructure(p)
    const mo = anodeLine('Mo', 'Ka1').lambda
    const all = powderPattern(al, { lambda: mo, formFactors: p.formFactors, outOfFigure: 'mark' })
    const marked = all.filter((x) => x.outOfFigure)
    expect(marked.length).toBeGreaterThan(10)
    marked.forEach((x) => {
      expect(1 / (2 * x.d)).toBeGreaterThan(0.8)
      expect(x.intensity).toBe(0)
      expect(x.abs2).toBe(0)
    })
    all.filter((x) => !x.outOfFigure).forEach((x) => expect(1 / (2 * x.d)).toBeLessThanOrEqual(0.8 + 1e-12))
    const def = powderPattern(al, { lambda: mo, formFactors: p.formFactors })
    expect(def.length).toBe(all.length - marked.length)
    for (const x of [...all, ...def]) {
      expect(Number.isFinite(x.intensity)).toBe(true)
      expect(Number.isFinite(x.abs2)).toBe(true)
    }
    expect(def.some((x) => x.outOfFigure)).toBe(false)
    // structureFactorOf lancia, invece di dare NaN, se f non è noto
    expect(() => structureFactorOf(al, [8, 8, 8], p.formFactors)).toThrow(RangeError)
    // con il Cu nessun picco esce dalla figura (sinθ/λ ≤ 1/λ = 0,65 Å⁻¹)
    expect(powderPattern(al, { lambda: CU_KA1, formFactors: p.formFactors, outOfFigure: 'mark' }).some((x) => x.outOfFigure)).toBe(false)
  })

  it('tutti i preset di polvere si costruiscono e danno picchi', () => {
    for (const p of POWDER_PRESETS) {
      const pk = powderPattern(powderPresetStructure(p), { lambda: CU_KA1, formFactors: p.formFactors })
      expect(pk.length).toBeGreaterThan(3)
      pk.forEach((x) => expect(Number.isFinite(x.intensity)).toBe(true))
    }
  })
})

describe('diffraction — precisione (r. 2919–2932, E34 r. 3502–3510)', () => {
  it('NaCl (220): 2θ = 46° con λ = 1,54 Å dà a₀ = 5,574 Å; Δd/d = cot 23°·0,0048 ≃ 0,011', () => {
    expect(dFromTwoTheta(46 * DEG, 1.54)).toBeCloseTo(1.9707, 4)
    expect(dFromTwoTheta(46 * DEG, 1.54) * Math.sqrt(8)).toBeCloseTo(5.574, 3)
    // a 45,45° la dispensa scrive 5,640 Å, che torna con λ = 1,5406 Å (con 1,54 Å viene 5,638)
    expect(dFromTwoTheta(45.45 * DEG, CU_KA1) * Math.sqrt(8)).toBeCloseTo(5.64, 3)
    expect(dFromTwoTheta(45.45 * DEG, 1.54) * Math.sqrt(8)).toBeCloseTo(5.638, 3)
    expect(relativeSpacingError(23 * DEG, 0.0048)).toBeCloseTo(-0.011, 3)
  })

  it('Al ±0,1° su 2θ: (111) θ = 19,24° → ±0,010 Å; (422) θ = 68,73° → ±0,0014 Å', () => {
    const a = 4.0495
    expect(deg(twoThetaCubic(CU_KA1, a, 3)) / 2).toBeCloseTo(19.24, 2)
    expect(deg(twoThetaCubic(CU_KA1, a, 24))).toBeCloseTo(137.46, 2)
    expect(latticeConstantError(a, 19.24 * DEG, 0.1 * DEG)).toBeCloseTo(0.01, 3)
    expect(latticeConstantError(a, 68.73 * DEG, 0.1 * DEG)).toBeCloseTo(0.0014, 4)
  })

  it('sin²θ = λ²N/4a² e a = λ√N/(2 sinθ) sono inverse', () => {
    const s2 = sin2ThetaCubic(CU_KA1, 5.431, 11)
    expect(latticeConstantFromPeak(CU_KA1, 11, Math.asin(Math.sqrt(s2)))).toBeCloseTo(5.431, 12)
  })
})
