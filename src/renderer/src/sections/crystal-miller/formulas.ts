/**
 * Formule vive della sezione «Direzioni e piani: indici di Miller» (dispensa §11, §12–§14).
 * Ogni termine colorato usa i QuantityId di `ui/theme.ts`:
 * - `hkl` per piani (hkl), intercette p, q, r, direzione [uvw] e distanza d_{hkl} (decisione post-revisione);
 * - `a` per le costanti reticolari a, b, c, i vettori della cella e l'area Ω₂.
 * Virgola decimale nel TeX scritta sempre `{,}`.
 */
import type { CrystalSystem } from '../../physics'

const q = (id: string, body: string): string => `\\htmlData{q=${id}}{${body}}`

const hkl = q('hkl', 'hkl')
const p = q('hkl', 'p')
const qr = q('hkl', 'q')
const r = q('hkl', 'r')
const h = q('hkl', 'h')
const k = q('hkl', 'k')
const l = q('hkl', 'l')
const dhkl = q('hkl', 'd_{hkl}')
const dhk = q('hkl', 'd_{hk}')
const a = q('a', 'a')
const b = q('a', 'b')
const c = q('a', 'c')
const omega2 = q('a', '\\Omega_2')

/** Definizione degli indici di Miller (dispensa §11). */
export const MILLER_DEFINITION_FORMULA = `(${h}\\,${k}\\,${l}) \\propto \\left(\\frac{1}{${p}},\\,\\frac{1}{${qr}},\\,\\frac{1}{${r}}\\right)`

/** Formula di d_hkl per il sistema cristallino attivo (tabella §14 e §13). */
export function dSpacingFormula(system: CrystalSystem): string {
  switch (system) {
    case 'cubic':
      return `${dhkl} = \\frac{${a}}{\\sqrt{${h}^2+${k}^2+${l}^2}}`
    case 'tetragonal':
      return `\\frac{1}{${dhkl}^2} = \\frac{${h}^2+${k}^2}{${a}^2} + \\frac{${l}^2}{${c}^2}`
    case 'orthorhombic':
      return `\\frac{1}{${dhkl}^2} = \\frac{${h}^2}{${a}^2} + \\frac{${k}^2}{${b}^2} + \\frac{${l}^2}{${c}^2}`
    case 'hexagonal':
      return `\\frac{1}{${dhkl}^2} = \\frac{4}{3}\\,\\frac{${h}^2+${h}${k}+${k}^2}{${a}^2} + \\frac{${l}^2}{${c}^2}`
    case 'trigonal':
    case 'monoclinic':
    case 'triclinic':
      return `${dhkl} = \\frac{2\\pi}{|\\mathbf{G}_{${hkl}}|}`
  }
}

/** Relazione tra direzione [uvw] e combinazione degli assi (dispensa §11). */
export const DIRECTION_FORMULA = `${q('hkl', '[uvw]')}:\\; \\mathbf{r} = u\\,${q('a', '\\mathbf{a}')}+v\\,${q('a', '\\mathbf{b}')}+w\\,${q('a', '\\mathbf{c}')}`

/** Angolo fra [hkl] e la normale al piano (hkl) (dispensa §11, §13). */
export const NORMAL_ANGLE_FORMULA = `\\theta_{\\perp} = \\angle\\!\\left(${q('hkl', '[hkl]')},\\,\\mathbf{n}_{(${hkl})}\\right)`

/** Vista 2D: spaziatura e densità lineare dei punti sulle rette (hk). */
export const FAMILY_2D_FORMULA = `${dhk} = \\frac{2\\pi}{|\\mathbf{G}_{${q('hkl', 'hk')}}|},\\qquad \\rho_{\\text{linea}} = \\frac{${dhk}}{${omega2}}`
