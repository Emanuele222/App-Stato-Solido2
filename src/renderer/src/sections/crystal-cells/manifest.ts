/**
 * Manifest della sezione «Celle: primitiva, convenzionale, Wigner–Seitz»
 * (dispensa «Struttura cristallina» §5, r. 352–529; figure `nacl`, `triangolo`, `ws2d`, `ws3d`).
 */

/** Motivi 2D della vista «Prova a costruire la cella». */
export type Lattice2DId = 'nacl' | 'square' | 'hexagonal' | 'oblique'

/**
 * Forme della cella. `primitive` è il parallelogramma di a₁, a₂ (quadrato √2·d nel «NaCl» 2D,
 * rombo di due triangoli nell'esagonale); `conventional` e `shifted` esistono solo nel «NaCl» 2D
 * (2d×2d e la stessa traslata, r. 474–479); `small` è il quadratino d×d (r. 480–484).
 */
export type ShapeId = 'triangle' | 'small' | 'primitive' | 'conventional' | 'shifted' | 'ws'

export type Lattice3DId = 'sc' | 'bcc' | 'fcc'

/**
 * «NaCl» 2D: distanza Na–Cl d (r. 464–494). La dispensa lascia d generico; qui 2,82 Å
 * come nella sezione «Reticolo, base e reticoli di Bravais 2D» (metà del lato del NaCl vero).
 */
export const NACL2D_D = 2.82

/** Lato dei reticoli quadrato ed esagonale (scelto per la sezione). */
export const LATTICE_A = 3

/**
 * Reticolo obliquo della figura `ws2d` (r. 404–411): a₁ = (1, 0), a₂ = (0,38; 0,92) in unità
 * del disegno, qui moltiplicati per 3 Å.
 */
export const OBLIQUE_A2: readonly [number, number] = [0.38, 0.92]

export const LATTICES_2D: readonly Lattice2DId[] = ['nacl', 'square', 'hexagonal', 'oblique']

/** Forme disponibili per ciascun motivo (ordine del menu). */
export const SHAPES_BY_LATTICE: Readonly<Record<Lattice2DId, readonly ShapeId[]>> = {
  nacl: ['small', 'triangle', 'primitive', 'conventional', 'shifted', 'ws'],
  square: ['triangle', 'primitive', 'shifted', 'ws'],
  hexagonal: ['triangle', 'primitive', 'shifted', 'ws'],
  oblique: ['triangle', 'primitive', 'shifted', 'ws']
}

/** All'apertura: «NaCl» 2D con il quadratino d×d, non ancora traslato (incarico 20). */
export const INITIAL_LATTICE_2D: Lattice2DId = 'nacl'
export const INITIAL_SHAPE: ShapeId = 'small'

export const LATTICES_3D: readonly Lattice3DId[] = ['sc', 'bcc', 'fcc']
export const INITIAL_LATTICE_3D: Lattice3DId = 'bcc'

/** Lato a della cella cubica convenzionale (Å): cursore della vista 3D. */
export const A3D = { min: 2.5, max: 6.5, step: 0.01, digits: 2, initial: 4 } as const

/** Passi della costruzione di Wigner–Seitz (r. 395–402). */
export const WS_STEPS = 4

/** Durata dell'animazione «Trasla per tutti gli R» (ms). */
export const TRANSLATE_ANIMATION_MS = 1100
