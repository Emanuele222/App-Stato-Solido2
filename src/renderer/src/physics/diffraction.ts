/**
 * Raggi X e sonde, legge di Bragg, Laue ed Ewald in 2D, somma reticolare,
 * fattore di struttura e di forma, diffrattogramma di polvere e indicizzazione.
 *
 * Fonte unica: materiale/struttura-cristallina/dispensa.tex (§12–§14; righe citate).
 * TypeScript puro. Unità: Å, Å⁻¹, keV ed eV; angoli in radianti (θ di Bragg dai
 * piani; 2θ angolo tra fascio incidente e diffratto, r. 1672–1673).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * API PER GLI AUTORI DELLE SEZIONI
 * ─────────────────────────────────────────────────────────────────────────────
 * Sonde e tubo
 *   photonWavelength(E_keV), photonEnergyKeV(λ), neutronWavelength(E_eV),
 *   electronWavelength(E_eV, relativistic = true)
 *   xrayTubeMinWavelength(V_kV) = hc/eV, moseleyKalphaEnergyKeV(Z) = 10,2 eV·(Z−1)²
 *   ANODES.Cu / ANODES.Mo: righe Kα1, Kα2, Kβ (λ, energia, intensità 100:50:20), soglia K
 *   characteristicLinesPresent(anode, V_kV)   righe solo sopra la soglia K (Cu 8,98 keV)
 * Bragg
 *   braggAngle(d, λ, n) → θ | null, braggOrders(d, λ), reflectionIndices(hkl, n) = (nh nk nl)
 *   twoThetaFromD(d, λ), dFromTwoTheta(2θ, λ), waveNumber(λ) = 2π/λ
 * Laue ed Ewald 2D (k termina in O, cerchio di raggio 2π/λ centrato nella coda di k)
 *   ewald2D({ recip, lambda, incidentAngle, crystalRotation?, tolerance? })
 *     tolleranza di default ewaldDefaultTolerance(recip, λ) = η·Ω_rec/(4πk), con η = EWALD_EXPECTED_REFLECTIONS
 *     = 0,25 riflessi attesi per un'orientazione a caso, a ogni λ: con cristallo fermo di solito non
 *     c'è nessun riflesso (r. 2266–2267, 2293–2294, 2392–2393)
 *   laue2D({ recip, lambdaMin, lambdaMax, incidentAngle, crystalRotation? })
 *   powderRings2D(recip, λ)       anelli |G| ≤ 4π/λ con 2θ
 *   laueResidual2D(k, G) = 2k·G + G²
 * Somma reticolare: latticeSum1D(N, Ka) = sin²(NKa/2)/sin²(Ka/2), N² al picco
 * Fattore di struttura (segno della dispensa, e^{−iG·r}, r. 2486)
 *   structureFactor(sites, hkl) → { re, im, abs2, phasors, path }  (path = fasori testa-coda)
 *   structureFactorOf(structure, hkl, formFactors?)
 *   reflectionStatus(structure, hkl) → 'allowed' | 'weak' | 'extinct'
 *     'weak' = |S|² ∝ (f_A − f_B)², nullo solo se i fattori di forma sono uguali (non vuol dire
 *     «debole»: nel CsCl questi riflessi si vedono tutti, r. 2633–2635)
 *   isLatticeExtinction(structure, hkl)   estinto già dalla centratura (es. (100) nel FCC)
 * Fattore di forma
 *   gFromSinThetaOverLambda(s) = 4πs, sinThetaOverLambdaFromG(G)
 *   hydrogenFormFactor(G) = 16/(4 + G²a₀²)²
 *   ALUMINUM_FORM_FACTOR (fromFigure: true), aluminumFormFactor(s) → f | null fuori da [0; 0,8]
 *   FormFactorSpec: per specie un numero o una funzione di sinθ/λ che può restituire null
 *   (fuori dai dati); structureFactorOf lancia RangeError se un f è null
 * Polvere
 *   powderPattern(structure, { lambda, formFactors?, include?, outOfFigure? }) → PowderPeak[]
 *     intensity = Σ|S|² × molteplicità, con f costante o f(sinθ/λ) se data; niente fattori
 *     geometrici (Lorentz-polarizzazione, r. 2892–2893). I picchi dove un f è null (Al oltre
 *     0,8 Å⁻¹, per esempio con il Mo) sono esclusi (default) o marcati outOfFigure: mai NaN
 *   powderPatternLines(structure, lines, opts)   più righe (Kα1 + Kβ…), intensità × peso della riga
 *   POWDER_PRESETS: Si, Al, W, NaCl, KCl, CsCl, CsI, Mg, KBr, GaAs
 * Indicizzazione cubica
 *   cubicAllowedN(kind, Nmax), cubicHklForN(N), sin2ThetaCubic(λ, a, N), twoThetaCubic(λ, a, N),
 *   latticeConstantFromPeak(λ, N, θ), indexCubicPattern(2θ[], λ),
 *   relativeSpacingError(θ, Δθ) = −cotθ Δθ, latticeConstantError(a, θ, Δ2θ)
 * ─────────────────────────────────────────────────────────────────────────────
 */
import {
  ANGSTROM_IN_M,
  BOHR_RADIUS_M,
  C_LIGHT_M_S,
  E_CHARGE_C,
  HC_KEV_ANG,
  ME_KG,
  NEUTRON_MASS_KG,
  PLANCK_J_S
} from './constants'
import {
  add2,
  angleBetween2,
  cellArea2D,
  dot2,
  dSpacing3D,
  latticePoints2D,
  norm2,
  rotate2,
  scale2,
  type Lattice2D,
  type Vec2,
  type Vec3
} from './lattice'
import {
  buildStructure,
  familyMembers,
  type CrystalStructure,
  type StructureId
} from './structures'

const TWO_PI = 2 * Math.PI

// ═════════════════════════════════════════════════════════════════════════════
// Sonde e tubo a raggi X
// ═════════════════════════════════════════════════════════════════════════════

/** Fotoni: λ = hc/E, λ[Å] ≃ 12,4/E[keV] (r. 1410–1411). */
export function photonWavelength(energyKeV: number): number {
  if (!(energyKeV > 0)) throw new RangeError(`energia non valida: ${energyKeV}`)
  return HC_KEV_ANG / energyKeV
}

/** Energia di un fotone di lunghezza d'onda λ (Å), in keV. */
export function photonEnergyKeV(lambda: number): number {
  if (!(lambda > 0)) throw new RangeError(`lunghezza d'onda non valida: ${lambda}`)
  return HC_KEV_ANG / lambda
}

/** Neutroni: λ = h/√(2mE), λ[Å] ≃ 0,286/√E[eV] (r. 1416–1417). */
export function neutronWavelength(energyEv: number): number {
  if (!(energyEv > 0)) throw new RangeError(`energia non valida: ${energyEv}`)
  return PLANCK_J_S / Math.sqrt(2 * NEUTRON_MASS_KG * energyEv * E_CHARGE_C) / ANGSTROM_IN_M
}

/**
 * Elettroni accelerati: λ = h/√(2meV(1 + eV/2mc²)) con la correzione relativistica
 * (r. 1434–1437), oppure λ = h/√(2meV) ≃ 12,3/√E[eV] Å senza (r. 1419).
 */
export function electronWavelength(energyEv: number, relativistic = true): number {
  if (!(energyEv > 0)) throw new RangeError(`energia non valida: ${energyEv}`)
  const eJ = energyEv * E_CHARGE_C
  const corr = relativistic ? 1 + eJ / (2 * ME_KG * C_LIGHT_M_S * C_LIGHT_M_S) : 1
  return PLANCK_J_S / Math.sqrt(2 * ME_KG * eJ * corr) / ANGSTROM_IN_M
}

/** Inizio del continuo: λ_min = hc/eV ≃ 12,4/V[kV] Å (r. 1470–1474). */
export function xrayTubeMinWavelength(voltageKV: number): number {
  if (!(voltageKV > 0)) throw new RangeError(`tensione non valida: ${voltageKV}`)
  return HC_KEV_ANG / voltageKV
}

/** Coefficiente della legge di Moseley, ¾·13,6 eV ≃ 10,2 eV (r. 1505). */
export const MOSELEY_COEFF_EV = 10.2

/** Legge di Moseley: E_Kα ≃ 10,2 eV·(Z − 1)², in keV (r. 1503–1509): Cu 8,0, Mo 17,1. */
export function moseleyKalphaEnergyKeV(z: number): number {
  return (MOSELEY_COEFF_EV * (z - 1) ** 2) / 1000
}

export type AnodeId = 'Cu' | 'Mo'
export type XrayLineId = 'Ka1' | 'Ka2' | 'Kb'

export interface XrayLine {
  readonly id: XrayLineId
  /** Å (tabella r. 1528–1540). */
  readonly lambda: number
  /** keV, da E = hc/λ. */
  readonly energyKeV: number
  /** Intensità relativa 100 : 50 : 20 (r. 1498–1499). */
  readonly relativeIntensity: number
}

export interface Anode {
  readonly id: AnodeId
  readonly z: number
  readonly lines: readonly XrayLine[]
  /**
   * Energia di legame della shell K in keV: sotto questa tensione le righe non ci
   * sono (r. 1551–1554). La dispensa la dà solo per il Cu (8,98 keV, r. 1553); per il
   * Mo non la dà, quindi è null.
   */
  readonly kEdgeKeV: number | null
}

const line = (id: XrayLineId, lambda: number, relativeIntensity: number): XrayLine => ({
  id,
  lambda,
  energyKeV: HC_KEV_ANG / lambda,
  relativeIntensity
})

/** Righe caratteristiche di Cu e Mo (tabella r. 1528–1540). */
export const ANODES: Readonly<Record<AnodeId, Anode>> = {
  Cu: { id: 'Cu', z: 29, kEdgeKeV: 8.98, lines: [line('Ka1', 1.5406, 100), line('Ka2', 1.54439, 50), line('Kb', 1.39222, 20)] },
  // kEdgeKeV null: la soglia K del Mo non è data dalla dispensa.
  Mo: { id: 'Mo', z: 42, kEdgeKeV: null, lines: [line('Ka1', 0.7093, 100), line('Ka2', 0.71359, 50), line('Kb', 0.63229, 20)] }
}

export function anodeLine(anode: AnodeId, id: XrayLineId): XrayLine {
  return ANODES[anode].lines.find((l) => l.id === id) as XrayLine
}

/**
 * Le righe compaiono solo se gli elettroni (eV) superano l'energia di legame della
 * shell K, non basta eV > E_Kα (r. 1551–1554): Cu a 8,5 kV no. null se la soglia
 * non è nota (Mo).
 */
export function characteristicLinesPresent(anode: AnodeId, voltageKV: number): boolean | null {
  const edge = ANODES[anode].kEdgeKeV
  return edge === null ? null : voltageKV > edge
}

// ═════════════════════════════════════════════════════════════════════════════
// Bragg
// ═════════════════════════════════════════════════════════════════════════════

/** Angolo di Bragg θ da 2d sinθ = nλ (r. 1649); null se nλ > 2d (r. 1656–1657). */
export function braggAngle(d: number, lambda: number, n = 1): number | null {
  const s = (n * lambda) / (2 * d)
  if (!(s >= 0) || s > 1) return null
  return Math.asin(s)
}

/** Tutti gli ordini ammessi n = 1, 2, … con nλ ≤ 2d. */
export function braggOrders(d: number, lambda: number): { readonly n: number; readonly theta: number }[] {
  const out: { n: number; theta: number }[] = []
  for (let n = 1; n * lambda <= 2 * d * (1 + 1e-12); n++) out.push({ n, theta: braggAngle(d, lambda, n) ?? Math.PI / 2 })
  return out
}

/** Il riflesso di ordine n dai piani (hkl) si chiama (nh nk nl): d_{nh nk nl} = d_hkl/n (r. 1734–1747). */
export function reflectionIndices(hkl: Vec3, n: number): Vec3 {
  return [n * hkl[0], n * hkl[1], n * hkl[2]]
}

/** 2θ del primo ordine da d (null se λ > 2d). */
export function twoThetaFromD(d: number, lambda: number): number | null {
  const t = braggAngle(d, lambda, 1)
  return t === null ? null : 2 * t
}

/** d dal 2θ misurato: d = λ/(2 sinθ). */
export function dFromTwoTheta(twoTheta: number, lambda: number): number {
  return lambda / (2 * Math.sin(twoTheta / 2))
}

/** |k| = 2π/λ. */
export function waveNumber(lambda: number): number {
  return TWO_PI / lambda
}

// ═════════════════════════════════════════════════════════════════════════════
// Laue ed Ewald in 2D
// ═════════════════════════════════════════════════════════════════════════════

/** Condizione di Laue per diffusione elastica: 2k·G + G² = 0 (r. 2186–2195). */
export function laueResidual2D(k: Vec2, g: Vec2): number {
  return 2 * dot2(k, g) + dot2(g, g)
}

export interface EwaldSetup2D {
  /** Reticolo reciproco (b₁, b₂) prima della rotazione. */
  readonly recip: Lattice2D
  readonly lambda: number
  /** Direzione di k (radianti dall'asse x). */
  readonly incidentAngle: number
  /** Rotazione del cristallo (radianti, antioraria), applicata al reticolo reciproco. */
  readonly crystalRotation?: number
  /**
   * Tolleranza su ||k + G| − k| in Å⁻¹. Per default ewaldDefaultTolerance(recip, λ)
   * (vedi ewald2D); un valore passato qui la sostituisce.
   */
  readonly tolerance?: number
}

export interface EwaldPoint2D {
  readonly hk: Vec2
  /** G ruotato con il cristallo. */
  readonly g: Vec2
  /** |k + G| − k: zero se G è sulla circonferenza. */
  readonly deviation: number
}

export interface EwaldReflection2D extends EwaldPoint2D {
  /** k′ = k + G (r. 2290–2291). */
  readonly kPrime: Vec2
  readonly twoTheta: number
}

export interface Ewald2D {
  readonly k: Vec2
  /** Centro della circonferenza: la coda di k, cioè −k (k termina nell'origine O). */
  readonly center: Vec2
  readonly radius: number
  /** Raggio del disco dei G raggiungibili: 2k = 4π/λ, cioè d ≥ λ/2 (r. 2295–2298). */
  readonly reachRadius: number
  /** Reticolo reciproco ruotato. */
  readonly recip: Lattice2D
  /** Punti G ≠ 0 nel disco |G| ≤ 4π/λ. */
  readonly points: readonly EwaldPoint2D[]
  /** Punti sulla circonferenza entro la tolleranza. */
  readonly reflections: readonly EwaldReflection2D[]
}

/**
 * Riflessi attesi, in media su orientazioni a caso del cristallo, con la tolleranza
 * di default di ewald2D: 0,25, cioè di solito nessuno (r. 2266–2267, 2293–2294).
 */
export const EWALD_EXPECTED_REFLECTIONS = 0.25

/**
 * Tolleranza di default di ewald2D: η·Ω_rec/(4πk), con Ω_rec l'area della cella del
 * reciproco, k = 2π/λ e η = EWALD_EXPECTED_REFLECTIONS. Una corona di semilarghezza
 * t attorno alla circonferenza ha area ≈ 2πk·2t e contiene in media 4πk·t/Ω_rec punti
 * del reciproco: con questa t sono η per qualunque λ e reticolo. Una tolleranza
 * fissa (per esempio l'1 % di k, o una frazione fissa di |b|) farebbe crescere i
 * riflessi come a/λ: con λ = 0,3 Å e a = 4 Å l'1 % di k ne accende decine.
 */
export function ewaldDefaultTolerance(recip: Lattice2D, lambda: number): number {
  return (EWALD_EXPECTED_REFLECTIONS * cellArea2D(recip) * lambda) / (8 * Math.PI * Math.PI)
}

function rotatedRecip(recip: Lattice2D, angle: number): Lattice2D {
  return angle ? { a1: rotate2(recip.a1, angle), a2: rotate2(recip.a2, angle) } : recip
}

/**
 * Costruzione di Ewald 2D, monocromatica (r. 2282–2298): trova i G che cadono
 * sulla circonferenza |k + G| = k, con k′ = k + G e l'angolo 2θ tra k e k′.
 * Tolleranza di default: ewaldDefaultTolerance(recip, λ), scelta perché in media
 * cadano sulla circonferenza 0,25 punti, a ogni λ: come nella dispensa, con cristallo
 * fermo e luce monocromatica in generale non c'è nessun riflesso (r. 2266–2267,
 * 2293–2294, 2392–2393). Una tolleranza esplicita del chiamante la sostituisce.
 */
export function ewald2D(setup: EwaldSetup2D): Ewald2D {
  const kMag = waveNumber(setup.lambda)
  const k: Vec2 = [kMag * Math.cos(setup.incidentAngle), kMag * Math.sin(setup.incidentAngle)]
  const recip = rotatedRecip(setup.recip, setup.crystalRotation ?? 0)
  const tol = setup.tolerance ?? ewaldDefaultTolerance(recip, setup.lambda)
  const points: EwaldPoint2D[] = []
  const reflections: EwaldReflection2D[] = []
  for (const q of latticePoints2D(recip, { kind: 'circle', radius: 2 * kMag })) {
    if (q.n1 === 0 && q.n2 === 0) continue
    const kp = add2(k, q.r)
    const p: EwaldPoint2D = { hk: [q.n1, q.n2], g: q.r, deviation: norm2(kp) - kMag }
    points.push(p)
    if (Math.abs(p.deviation) <= tol) reflections.push({ ...p, kPrime: kp, twoTheta: angleBetween2(k, kp) })
  }
  return { k, center: scale2(k, -1), radius: kMag, reachRadius: 2 * kMag, recip, points, reflections }
}

export interface LaueSetup2D {
  readonly recip: Lattice2D
  readonly lambdaMin: number
  readonly lambdaMax: number
  readonly incidentAngle: number
  readonly crystalRotation?: number
}

export interface LaueReflection2D {
  readonly hk: Vec2
  readonly g: Vec2
  /** La lunghezza d'onda dello spettro che soddisfa Laue per questo G. */
  readonly lambda: number
  readonly kPrime: Vec2
  readonly twoTheta: number
}

/**
 * Metodo di Laue (fascio policromatico, r. 2396–2399): ogni λ ha la sua sfera; un G
 * è raggiunto dalla λ = −4π(k̂·G)/G² (da 2k·G + G² = 0) se λ_min ≤ λ ≤ λ_max.
 */
export function laue2D(setup: LaueSetup2D): LaueReflection2D[] {
  if (!(setup.lambdaMin > 0) || !(setup.lambdaMax >= setup.lambdaMin)) throw new RangeError('intervallo di λ non valido')
  const recip = rotatedRecip(setup.recip, setup.crystalRotation ?? 0)
  const kHat: Vec2 = [Math.cos(setup.incidentAngle), Math.sin(setup.incidentAngle)]
  const out: LaueReflection2D[] = []
  for (const q of latticePoints2D(recip, { kind: 'circle', radius: (2 * TWO_PI) / setup.lambdaMin })) {
    if (q.n1 === 0 && q.n2 === 0) continue
    const proj = dot2(kHat, q.r)
    if (proj >= 0) continue
    const lambda = (-2 * TWO_PI * proj) / dot2(q.r, q.r)
    if (lambda < setup.lambdaMin * (1 - 1e-12) || lambda > setup.lambdaMax * (1 + 1e-12)) continue
    const k = scale2(kHat, TWO_PI / lambda)
    const kp = add2(k, q.r)
    out.push({ hk: [q.n1, q.n2], g: q.r, lambda, kPrime: kp, twoTheta: angleBetween2(k, kp) })
  }
  return out
}

export interface PowderRing2D {
  /** |G| in Å⁻¹. */
  readonly g: number
  readonly d: number
  readonly twoTheta: number
  readonly members: readonly Vec2[]
}

/**
 * Polveri in 2D (r. 2422–2433): i cristalliti hanno tutte le orientazioni, quindi
 * contano solo i moduli |G| ≤ 4π/λ; ogni anello dà 2θ = 2 arcsin(λ|G|/4π).
 */
export function powderRings2D(recip: Lattice2D, lambda: number): PowderRing2D[] {
  const reach = (2 * TWO_PI) / lambda
  const rings: { g: number; members: Vec2[] }[] = []
  for (const q of latticePoints2D(recip, { kind: 'circle', radius: reach })) {
    if (q.n1 === 0 && q.n2 === 0) continue
    const g = norm2(q.r)
    const r = rings.find((x) => Math.abs(x.g - g) <= 1e-9 * g)
    if (r) r.members.push([q.n1, q.n2])
    else rings.push({ g, members: [[q.n1, q.n2]] })
  }
  return rings
    .sort((x, y) => x.g - y.g)
    .map((r) => ({ g: r.g, d: TWO_PI / r.g, twoTheta: 2 * Math.asin(Math.min(1, (lambda * r.g) / (2 * TWO_PI))), members: r.members }))
}

// ═════════════════════════════════════════════════════════════════════════════
// Somma reticolare
// ═════════════════════════════════════════════════════════════════════════════

/**
 * |Σₙ e^{−inKa}|² = sin²(NKa/2)/sin²(Ka/2) per una fila di N atomi (r. 2152), con il
 * limite N² per Ka → 2πm. E28: N = 10 dà 100, ≈ 41 e 0.
 */
export function latticeSum1D(n: number, ka: number): number {
  if (!Number.isInteger(n) || n < 1) throw new RangeError(`N non valido: ${n}`)
  const half = ka / 2
  const m = Math.round(half / Math.PI)
  const eps = half - m * Math.PI
  if (Math.abs(eps) < 1e-7) return n * n * (1 - ((n * n - 1) * eps * eps) / 3)
  const r = Math.sin(n * eps) / Math.sin(eps)
  return r * r
}

// ═════════════════════════════════════════════════════════════════════════════
// Fattore di struttura
// ═════════════════════════════════════════════════════════════════════════════

export interface ScatteringSite {
  /** Coordinate frazionarie nella cella a cui si riferiscono gli indici. */
  readonly frac: Vec3
  /** Fattore di forma fⱼ. */
  readonly f: number
}

export interface StructureFactor {
  readonly re: number
  readonly im: number
  /** |S_G|², proporzionale all'intensità. */
  readonly abs2: number
  /** Fasori fⱼ e^{−iG·rⱼ} come (Re, Im). */
  readonly phasors: readonly Vec2[]
  /** Somma testa-coda dei fasori: parte da (0, 0) e finisce in S_G (length = siti + 1). */
  readonly path: readonly Vec2[]
}

/**
 * S_G = Σⱼ fⱼ e^{−2πi(hxⱼ + kyⱼ + lzⱼ)} con il segno della dispensa (r. 2486); le
 * slide usano e^{+i…}, che coniuga S ma lascia invariato |S|² (r. 2513).
 */
export function structureFactor(sites: readonly ScatteringSite[], hkl: Vec3): StructureFactor {
  let re = 0
  let im = 0
  const phasors: Vec2[] = []
  const path: Vec2[] = [[0, 0]]
  for (const s of sites) {
    const ph = TWO_PI * (hkl[0] * s.frac[0] + hkl[1] * s.frac[1] + hkl[2] * s.frac[2])
    const p: Vec2 = [s.f * Math.cos(ph), -s.f * Math.sin(ph)]
    phasors.push(p)
    re += p[0]
    im += p[1]
    path.push([re, im])
  }
  return { re, im, abs2: re * re + im * im, phasors, path }
}

/**
 * Fattori di forma per specie: un numero costante oppure una funzione di
 * sinθ/λ (Å⁻¹), che può restituire null dove non ci sono dati (aluminumFormFactor
 * oltre 0,8 Å⁻¹). Le specie mancanti valgono 1.
 */
export type FormFactorSpec = Readonly<Record<string, number | ((sinThetaOverLambda: number) => number | null)>>

function formFactorValue(spec: FormFactorSpec | undefined, species: string, s: number): number | null {
  const v = spec?.[species]
  if (v === undefined) return 1
  const f = typeof v === 'number' ? v : v(s)
  return f === null || !Number.isFinite(f) ? null : f
}

/** Vero se tutti i fattori di forma della struttura sono noti al riflesso (hkl). */
function formFactorsKnown(s: CrystalStructure, hkl: Vec3, formFactors?: FormFactorSpec): boolean {
  const sOverL = 1 / (2 * dSpacing3D(s.cell, hkl))
  return s.species.every((sp) => formFactorValue(formFactors, sp, sOverL) !== null)
}

/**
 * S_G di una struttura sulla sua cella convenzionale (cubo o prisma esagonale),
 * con gli indici (hkl) riferiti a quella cella (r. 2517–2520). Le funzioni di
 * `formFactors` sono valutate a sinθ/λ = 1/(2d). Lancia RangeError se un fattore di
 * forma è null (fuori dai dati) a quel sinθ/λ.
 */
export function structureFactorOf(s: CrystalStructure, hkl: Vec3, formFactors?: FormFactorSpec): StructureFactor {
  const sOverL = 1 / (2 * dSpacing3D(s.cell, hkl))
  return structureFactor(
    s.cellBasis.map((b) => {
      const f = formFactorValue(formFactors, b.species, sOverL)
      if (f === null) throw new RangeError(`fattore di forma di ${b.species} non noto a sinθ/λ = ${sOverL.toFixed(3)} Å⁻¹`)
      return { frac: b.frac, f }
    }),
    hkl
  )
}

export type ReflectionStatus = 'allowed' | 'weak' | 'extinct'

/**
 * Classificazione di un riflesso (tabella r. 2685–2704):
 * - 'extinct': S_G = 0 per qualsiasi fattore di forma (estinzione sistematica);
 * - 'weak': |S_G|² ∝ (f_A − f_B)², nullo SOLO se i fattori di forma delle specie sono
 *   uguali (NaCl/KCl dispari, CsCl/CsI somma dispari, zincoblenda 4m+2). Il nome non
 *   vuol dire che il picco sia debole: nel CsCl (f_Cs = 54, f_Cl = 18) questi riflessi
 *   si vedono tutti, come in un cubico semplice (r. 2633–2635); nel KCl e nel CsI quasi
 *   spariscono. L'intensità vera va presa da structureFactorOf con i fattori di forma;
 * - 'allowed' altrimenti.
 */
export function reflectionStatus(s: CrystalStructure, hkl: Vec3): ReflectionStatus {
  const generic: Record<string, number> = {}
  s.species.forEach((sp, i) => {
    generic[sp] = 1 + 0.7548776662 * (i + 1) + 0.1234 * (i + 1) ** 2
  })
  const scale = s.cellBasis.reduce((acc, b) => acc + generic[b.species], 0)
  const sg = structureFactor(s.cellBasis.map((b) => ({ frac: b.frac, f: generic[b.species] })), hkl)
  if (Math.sqrt(sg.abs2) <= 1e-9 * scale) return 'extinct'
  const se = structureFactor(s.cellBasis.map((b) => ({ frac: b.frac, f: 1 })), hkl)
  if (Math.sqrt(se.abs2) <= 1e-9 * s.cellBasis.length) return 'weak'
  return 'allowed'
}

const LATTICE_POINTS_IN_CELL: Readonly<Record<CrystalStructure['bravais'], readonly Vec3[]>> = {
  sc: [[0, 0, 0]],
  hexagonal: [[0, 0, 0]],
  bcc: [
    [0, 0, 0],
    [0.5, 0.5, 0.5]
  ],
  fcc: [
    [0, 0, 0],
    [0.5, 0.5, 0],
    [0.5, 0, 0.5],
    [0, 0.5, 0.5]
  ]
}

/**
 * Vero se il riflesso è già estinto dalla centratura del reticolo di Bravais
 * (BCC h+k+l dispari, FCC indici misti, r. 2525–2580), qualunque sia la base.
 */
export function isLatticeExtinction(s: CrystalStructure, hkl: Vec3): boolean {
  const pts = LATTICE_POINTS_IN_CELL[s.bravais]
  return structureFactor(pts.map((f) => ({ frac: f, f: 1 })), hkl).abs2 < 1e-12
}

// ═════════════════════════════════════════════════════════════════════════════
// Fattore di forma
// ═════════════════════════════════════════════════════════════════════════════

/** G = 4π sinθ/λ (r. 2727). */
export function gFromSinThetaOverLambda(s: number): number {
  return 4 * Math.PI * s
}

export function sinThetaOverLambdaFromG(g: number): number {
  return g / (4 * Math.PI)
}

/** Raggio di Bohr a₀ in Å (da constants.ts). */
const BOHR_ANG = BOHR_RADIUS_M / ANGSTROM_IN_M

/** Idrogeno, n(r) = e^{−2r/a₀}/(πa₀³): f(G) = 16/(4 + G²a₀²)² (E29, r. 3453–3461); f(0) = 1. */
export function hydrogenFormFactor(g: number): number {
  const x = g * BOHR_ANG
  return 16 / (4 + x * x) ** 2
}

export interface TabulatedFormFactor {
  readonly z: number
  /** I punti sono letti da una figura: le sezioni devono dichiararlo a schermo. */
  readonly fromFigure: true
  readonly source: string
  /** Coppie (sinθ/λ in Å⁻¹, f), sinθ/λ crescente. */
  readonly points: readonly Vec2[]
  readonly sMax: number
}

/**
 * Fattore di forma dell'alluminio (atomo isolato) letto dalla figura
 * `fattore_forma_al` della dispensa (testo r. 2763–2768, figura r. 2775–2781): un
 * punto ogni 0,0267 Å⁻¹ della curva disegnata, f(0) = Z = 13. Al³⁺ (f(0) = 10,
 * r. 2786–2788) non è nella figura e resta fuori.
 */
export const ALUMINUM_FORM_FACTOR: TabulatedFormFactor = {
  z: 13,
  fromFigure: true,
  source: 'dispensa, figura fattore_forma_al (r. 2775–2781)',
  sMax: 0.8,
  points: [
    [0, 13], [0.02667, 12.827], [0.05333, 12.377], [0.08, 11.743], [0.10667, 11.06], [0.13333, 10.417],
    [0.16, 9.853], [0.18667, 9.373], [0.21333, 8.963], [0.24, 8.6], [0.26667, 8.263], [0.29333, 7.947],
    [0.32, 7.643], [0.34667, 7.347], [0.37333, 7.05], [0.4, 6.76], [0.42667, 6.473], [0.45333, 6.187],
    [0.48, 5.907], [0.50667, 5.63], [0.53333, 5.36], [0.56, 5.097], [0.58667, 4.843], [0.61333, 4.6],
    [0.64, 4.367], [0.66667, 4.143], [0.69333, 3.933], [0.72, 3.737], [0.74667, 3.55], [0.77333, 3.377],
    [0.8, 3.213]
  ]
}

/** Interpolazione cubica monotona (Fritsch–Carlson) di punti con ascissa crescente. */
function monotoneInterpolate(points: readonly Vec2[], x: number): number {
  const n = points.length
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  let i = 0
  while (i < n - 2 && x > xs[i + 1]) i++
  const delta: number[] = []
  for (let j = 0; j < n - 1; j++) delta.push((ys[j + 1] - ys[j]) / (xs[j + 1] - xs[j]))
  const m: number[] = new Array(n)
  m[0] = delta[0]
  m[n - 1] = delta[n - 2]
  for (let j = 1; j < n - 1; j++) m[j] = delta[j - 1] * delta[j] <= 0 ? 0 : (delta[j - 1] + delta[j]) / 2
  for (let j = 0; j < n - 1; j++) {
    if (delta[j] === 0) {
      m[j] = 0
      m[j + 1] = 0
      continue
    }
    const a = m[j] / delta[j]
    const b = m[j + 1] / delta[j]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[j] = t * a * delta[j]
      m[j + 1] = t * b * delta[j]
    }
  }
  const h = xs[i + 1] - xs[i]
  const t = (x - xs[i]) / h
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  )
}

/**
 * f dell'alluminio a sinθ/λ (Å⁻¹), interpolando in modo monotono i punti della
 * figura; null fuori da [0; 0,8] Å⁻¹, dove la figura non dice nulla.
 */
export function aluminumFormFactor(sinThetaOverLambda: number): number | null {
  const s = sinThetaOverLambda
  if (!(s >= 0) || s > ALUMINUM_FORM_FACTOR.sMax + 1e-12) return null
  return monotoneInterpolate(ALUMINUM_FORM_FACTOR.points, Math.min(s, ALUMINUM_FORM_FACTOR.sMax))
}

// ═════════════════════════════════════════════════════════════════════════════
// Diffrattogramma di polvere
// ═════════════════════════════════════════════════════════════════════════════

export type PowderStatus = 'observed' | 'weak' | 'extinct'

export interface PowderFamily {
  /** Indice rappresentativo della famiglia {hkl}. */
  readonly hkl: Vec3
  readonly multiplicity: number
  /** |S_G|² medio sui membri (uguale per tutti nelle strutture della dispensa). */
  readonly abs2: number
  readonly status: ReflectionStatus
}

export interface PowderPeak {
  /** Famiglia rappresentativa (la prima in ordine: 511 prima di 333). */
  readonly hkl: Vec3
  /** Famiglie che cadono allo stesso angolo (es. 511 e 333, N = 27). */
  readonly families: readonly PowderFamily[]
  /** N = h² + k² + l², solo per i cubici. */
  readonly n?: number
  /** Somma delle molteplicità delle famiglie coincidenti. */
  readonly multiplicity: number
  readonly d: number
  readonly theta: number
  readonly twoTheta: number
  readonly sinTheta: number
  readonly sin2Theta: number
  /** |S_G|² della famiglia rappresentativa. */
  readonly abs2: number
  /**
   * Σ |S_G|² × molteplicità sulle famiglie (con f dentro S_G), moltiplicato per il
   * peso della riga in powderPatternLines. Niente fattore di Lorentz-polarizzazione:
   * la dispensa ne parla solo a parole, «fattori geometrici» (r. 2892–2893).
   */
  readonly intensity: number
  readonly status: PowderStatus
  readonly lambda: number
  /** Riga del tubo (solo in powderPatternLines). */
  readonly line?: string
  /**
   * Solo con outOfFigure: 'mark': il fattore di forma non è noto a questo sinθ/λ
   * (Al oltre 0,8 Å⁻¹). Allora abs2 e intensity valgono 0 per convenzione e non
   * vanno disegnati come intensità: la posizione (d, 2θ) è giusta.
   */
  readonly outOfFigure?: true
}

export interface PowderOptions {
  readonly lambda: number
  readonly formFactors?: FormFactorSpec
  /**
   * 'observed': solo i picchi osservati e deboli; 'withExtinct' (default): anche
   * quelli permessi dal reticolo ma cancellati dalla base (es. 200 e 222 del Si);
   * 'all': anche quelli estinti dalla centratura (es. 100 nel FCC).
   */
  readonly include?: 'observed' | 'withExtinct' | 'all'
  /**
   * Picchi in cui un fattore di forma è null (fuori dai dati, es. la curva dell'Al
   * oltre sinθ/λ = 0,8 Å⁻¹ con la riga del Mo): 'exclude' (default) li toglie,
   * 'mark' li tiene con outOfFigure: true e intensità 0. Mai NaN.
   */
  readonly outOfFigure?: 'exclude' | 'mark'
}

function representative(members: readonly Vec3[]): Vec3 {
  const score = (v: Vec3): number => (v[0] >= 0 ? 1 : 0) + (v[1] >= 0 ? 1 : 0) + (v[2] >= 0 ? 1 : 0)
  return [...members].sort((u, v) => score(v) - score(u) || v[0] - u[0] || v[1] - u[1] || v[2] - u[2])[0]
}

/**
 * Riflessi di polvere di una struttura (con i suoi a, c) a lunghezza d'onda λ:
 * famiglie {hkl} con d ≥ λ/2 (sfera di Ewald, r. 2296–2298), 2θ, |S_G|²,
 * molteplicità, stato; le famiglie con lo stesso d sono raggruppate (511/333).
 * Ordinati per 2θ crescente.
 *
 * Intensità: Σ |S_G|² × molteplicità sulle famiglie del picco, con f costante (un
 * numero per specie, oppure 1) o f(sinθ/λ) se data come funzione. Mancano i
 * «fattori geometrici» (Lorentz-polarizzazione, assorbimento) di cui la dispensa
 * parla solo a parole (r. 2892–2893): le altezze sono indicative.
 */
export function powderPattern(s: CrystalStructure, opts: PowderOptions): PowderPeak[] {
  const { lambda } = opts
  const include = opts.include ?? 'withExtinct'
  const outOfFigure = opts.outOfFigure ?? 'exclude'
  const dMin = lambda / 2
  const lens = [s.cell.a1, s.cell.a2, s.cell.a3].map((v) => Math.hypot(v[0], v[1], v[2]))
  const bound = lens.map((l) => Math.floor(l / dMin + 1e-9))
  const seen = new Set<string>()
  const fams: { fam: PowderFamily; d: number; lattice: boolean; known: boolean }[] = []
  for (let h = -bound[0]; h <= bound[0]; h++) {
    for (let k = -bound[1]; k <= bound[1]; k++) {
      for (let l = -bound[2]; l <= bound[2]; l++) {
        if (h === 0 && k === 0 && l === 0) continue
        const key = `${h},${k},${l}`
        if (seen.has(key)) continue
        const hkl: Vec3 = [h, k, l]
        const d = dSpacing3D(s.cell, hkl)
        if (d < dMin * (1 - 1e-12)) continue
        const members = familyMembers(s.system, hkl)
        for (const m of members) seen.add(`${m[0]},${m[1]},${m[2]}`)
        const lattice = isLatticeExtinction(s, hkl)
        if (lattice && include !== 'all') continue
        const status = reflectionStatus(s, hkl)
        if (status === 'extinct' && include === 'observed') continue
        const known = formFactorsKnown(s, hkl, opts.formFactors)
        if (!known && outOfFigure === 'exclude') continue
        const abs2 = known
          ? members.reduce((acc, m) => acc + structureFactorOf(s, m, opts.formFactors).abs2, 0) / members.length
          : 0
        fams.push({ fam: { hkl: representative(members), multiplicity: members.length, abs2, status }, d, lattice, known })
      }
    }
  }
  fams.sort((x, y) => y.d - x.d)
  const peaks: PowderPeak[] = []
  let i = 0
  while (i < fams.length) {
    let j = i + 1
    while (j < fams.length && Math.abs(fams[j].d - fams[i].d) <= 1e-9 * fams[i].d) j++
    const group = fams.slice(i, j)
    const famList = group.map((g) => g.fam).sort((u, v) => v.hkl[0] - u.hkl[0] || v.hkl[1] - u.hkl[1] || v.hkl[2] - u.hkl[2])
    const d = group[0].d
    const sinTheta = lambda / (2 * d)
    const theta = Math.asin(Math.min(1, sinTheta))
    const statuses = famList.map((f) => f.status)
    const status: PowderStatus = statuses.includes('allowed') ? 'observed' : statuses.includes('weak') ? 'weak' : 'extinct'
    const h0 = famList[0].hkl
    const base = {
      hkl: h0,
      families: famList,
      multiplicity: famList.reduce((acc, f) => acc + f.multiplicity, 0),
      d,
      theta,
      twoTheta: 2 * theta,
      sinTheta,
      sin2Theta: sinTheta * sinTheta,
      abs2: famList[0].abs2,
      intensity: famList.reduce((acc, f) => acc + f.abs2 * f.multiplicity, 0),
      status,
      lambda
    }
    const flagged = group.every((g) => g.known) ? base : { ...base, outOfFigure: true as const }
    peaks.push(s.system === 'cubic' ? { ...flagged, n: h0[0] * h0[0] + h0[1] * h0[1] + h0[2] * h0[2] } : flagged)
    i = j
  }
  return peaks
}

/**
 * Diffrattogramma con più righe del tubo (es. Kα1 e Kβ, r. 2888–2890): ogni picco
 * porta `line` e intensità × peso/100 (pesi 100 : 50 : 20 della tabella r. 1528–1540).
 */
export function powderPatternLines(
  s: CrystalStructure,
  lines: readonly { readonly id: string; readonly lambda: number; readonly weight: number }[],
  opts: Omit<PowderOptions, 'lambda'> = {}
): PowderPeak[] {
  const out: PowderPeak[] = []
  for (const ln of lines) {
    for (const p of powderPattern(s, { ...opts, lambda: ln.lambda })) {
      out.push({ ...p, intensity: (p.intensity * ln.weight) / 100, line: ln.id })
    }
  }
  return out.sort((x, y) => x.twoTheta - y.twoTheta)
}

export interface PowderPreset {
  readonly id: string
  readonly structure: StructureId
  readonly a: number
  readonly c?: number
  readonly species: readonly string[]
  /**
   * Fattori di forma: numero di elettroni dello ione come stima di f(0) = Z
   * (r. 2730–2736), oppure la curva dell'Al letta dalla figura (fromFigure).
   */
  readonly formFactors?: FormFactorSpec
  /** Valore approssimato (dispensa: «circa»). */
  readonly approximate?: boolean
  readonly source: string
}

/** Preset dei diffrattogrammi della sezione «Fattore di struttura» (progetto.md, Capitolo 3). */
export const POWDER_PRESETS: readonly PowderPreset[] = [
  { id: 'Si', structure: 'diamond', a: 5.431, species: ['Si'], source: 'a = 5,431 da r. 2876 ed E21 (r. 3196); la tabella r. 1105 dà 5,43' },
  {
    id: 'Al',
    structure: 'fcc',
    a: 4.0496,
    species: ['Al'],
    formFactors: { Al: aluminumFormFactor },
    source: 'a = 0,40496 nm della slide «Simple exercises» (r. 2910–2911; la tabella r. 877 dà 4,05, E27 ed E34 4,0495); figura fattore_forma_al'
  },
  { id: 'W', structure: 'bcc', a: 3.165, species: ['W'], source: 'a = 3,165 ricavato in E25 (testo r. 3210–3212, soluzione r. 3426–3430); la tabella r. 879 dà 3,16' },
  { id: 'NaCl', structure: 'nacl', a: 5.64, species: ['Na', 'Cl'], formFactors: { Na: 10, Cl: 18 }, source: 'a = 5,64 di E24 (r. 3209); la tabella r. 1030 dà 5,63; elettroni r. 2655–2657' },
  { id: 'KCl', structure: 'nacl', a: 6.29, species: ['K', 'Cl'], formFactors: { K: 18, Cl: 18 }, source: 'a tabella r. 1029, elettroni r. 2657' },
  { id: 'CsCl', structure: 'cscl', a: 4.11, species: ['Cs', 'Cl'], formFactors: { Cs: 54, Cl: 18 }, source: 'a tabella r. 1062, elettroni r. 2633–2634' },
  {
    id: 'CsI',
    structure: 'cscl',
    a: 4.0,
    species: ['Cs', 'I'],
    formFactors: { Cs: 54, I: 54 },
    approximate: true,
    // a ≈ 4 Å: la dispensa dà solo «circa 4 Å» per CsBr e CsI (r. 1050–1051)
    source: 'a ≈ 4 Å (r. 1050–1051), elettroni r. 2635'
  },
  { id: 'Mg', structure: 'hcp', a: 3.21, c: 5.21, species: ['Mg'], source: 'E26 (testo r. 3213, soluzione r. 3432–3437)' },
  { id: 'KBr', structure: 'nacl', a: 6.6, species: ['K', 'Br'], formFactors: { K: 18, Br: 36 }, source: 'a = 0,66 nm di E31 (testo r. 3227–3228, soluzione r. 3469–3487); la tabella r. 1030 dà 6,59' },
  { id: 'GaAs', structure: 'zincblende', a: 5.65, species: ['Ga', 'As'], formFactors: { Ga: 31, As: 33 }, source: 'a r. 1116, Z r. 2628' }
]

/** Struttura di un preset di polvere. */
export function powderPresetStructure(p: PowderPreset): CrystalStructure {
  return buildStructure(p.structure, p.a, p.c !== undefined ? { c: p.c, species: p.species } : { species: p.species })
}

// ═════════════════════════════════════════════════════════════════════════════
// Indicizzazione cubica
// ═════════════════════════════════════════════════════════════════════════════

export type CubicKind = 'sc' | 'bcc' | 'fcc' | 'diamond'

/** Famiglie {hkl} con h ≥ k ≥ l ≥ 0 e h² + k² + l² = N (es. 27 → 511, 333). */
export function cubicHklForN(n: number): Vec3[] {
  const out: Vec3[] = []
  const m = Math.floor(Math.sqrt(n))
  for (let h = m; h >= 0; h--) {
    for (let k = Math.min(h, m); k >= 0; k--) {
      const l2 = n - h * h - k * k
      if (l2 < 0) continue
      const l = Math.round(Math.sqrt(l2))
      if (l * l === l2 && l <= k) out.push([h, k, l])
    }
  }
  return out
}

/**
 * Valori di N = h² + k² + l² permessi fino a nMax (r. 2849–2860): SC 1,2,3,4,5,6,8,9…
 * (manca 7); BCC 2,4,6,…; FCC 3,4,8,11,12,16,19,20…; diamante 3,8,11,16,19,24…
 */
export function cubicAllowedN(kind: CubicKind, nMax: number): number[] {
  const s = buildStructure(kind, 1)
  const out: number[] = []
  for (let n = 1; n <= nMax; n++) {
    if (cubicHklForN(n).some((hkl) => reflectionStatus(s, hkl) === 'allowed')) out.push(n)
  }
  return out
}

/** sin²θ = (λ²/4a²)·N (r. 2849). */
export function sin2ThetaCubic(lambda: number, a: number, n: number): number {
  return ((lambda * lambda) / (4 * a * a)) * n
}

/** 2θ = arccos(1 − λ²N/(2a²)) (r. 2909); null se il riflesso non esiste. */
export function twoThetaCubic(lambda: number, a: number, n: number): number | null {
  const c = 1 - (lambda * lambda * n) / (2 * a * a)
  return c < -1 ? null : Math.acos(c)
}

/** a = λ√N/(2 sinθ) (r. 2861). */
export function latticeConstantFromPeak(lambda: number, n: number, theta: number): number {
  return (lambda * Math.sqrt(n)) / (2 * Math.sin(theta))
}

/** Δd/d = −cotθ Δθ (r. 2922). */
export function relativeSpacingError(theta: number, dTheta: number): number {
  return -dTheta / Math.tan(theta)
}

/** Errore assoluto su a da un errore Δ(2θ) sul picco a θ: |Δa| = a·cotθ·Δ(2θ)/2 (E34). */
export function latticeConstantError(a: number, theta: number, dTwoTheta: number): number {
  return Math.abs((a * (dTwoTheta / 2)) / Math.tan(theta))
}

export interface CubicIndexingFit {
  readonly kind: CubicKind
  readonly n: readonly number[]
  readonly hkl: readonly Vec3[]
  /** a da ogni picco. */
  readonly aValues: readonly number[]
  readonly a: number
  /** (max − min)/media dei valori di a. */
  readonly spread: number
}

export interface CubicIndexing {
  readonly sin2Theta: readonly number[]
  /** sin²θᵢ/sin²θ₁. */
  readonly ratios: readonly number[]
  /** Tutti e quattro i tipi, dal più coerente. */
  readonly fits: readonly CubicIndexingFit[]
  readonly best: CubicIndexingFit
  /** Tipi compatibili entro la tolleranza (SC e BCC si distinguono solo dal 7° picco). */
  readonly consistent: readonly CubicKind[]
}

/**
 * Indicizza un diffrattogramma cubico (r. 2849–2871): assegna ai picchi, in
 * ordine, i primi N permessi di ogni tipo di reticolo e confronta i valori di a.
 * `tol` è la dispersione relativa ammessa di a (default 2·10⁻³).
 */
export function indexCubicPattern(twoThetas: readonly number[], lambda: number, tol = 2e-3): CubicIndexing {
  if (twoThetas.length === 0) throw new RangeError('servono dei picchi')
  const sorted = [...twoThetas].sort((x, y) => x - y)
  const sin2 = sorted.map((t) => Math.sin(t / 2) ** 2)
  const ratios = sin2.map((x) => x / sin2[0])
  const kinds: CubicKind[] = ['sc', 'bcc', 'fcc', 'diamond']
  const fits: CubicIndexingFit[] = []
  for (const kind of kinds) {
    const seq = cubicAllowedN(kind, 400)
    if (seq.length < sorted.length) continue
    const n = seq.slice(0, sorted.length)
    const aValues = sorted.map((t, i) => latticeConstantFromPeak(lambda, n[i], t / 2))
    const mean = aValues.reduce((s, x) => s + x, 0) / aValues.length
    const spread = (Math.max(...aValues) - Math.min(...aValues)) / mean
    const s = buildStructure(kind, 1)
    const hkl = n.map((x) => cubicHklForN(x).find((v) => reflectionStatus(s, v) === 'allowed') as Vec3)
    fits.push({ kind, n, hkl, aValues, a: mean, spread })
  }
  fits.sort((x, y) => x.spread - y.spread)
  return {
    sin2Theta: sin2,
    ratios,
    fits,
    best: fits[0],
    consistent: fits.filter((f) => f.spread <= tol).map((f) => f.kind)
  }
}
