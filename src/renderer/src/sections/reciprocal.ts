/**
 * Registro del capitolo «Reticolo reciproco e diffrazione» (progetto.md «Capitolo 3»;
 * dispensa «Struttura cristallina» §§12–14). L'autore di ciascuna sezione tocca solo la
 * sua riga: importa il componente da `./<id>/…Section` e lo mette al posto di `null`.
 * Gli id sono anche i nomi delle cartelle delle sezioni.
 */
import { shellStrings as s } from '../strings'
import type { SectionEntry } from './types'
import { BraggSection } from './recip-bragg/BraggSection'
import { ReciprocalLatticeSection } from './recip-lattice/ReciprocalLatticeSection'
import { EwaldSection } from './recip-ewald/EwaldSection'
import { BrillouinSection } from './recip-brillouin/BrillouinSection'
import { StructureFactorSection } from './recip-structure-factor/StructureFactorSection'

export const RECIPROCAL_CHAPTER_ID = 'reciprocal-diffraction'

export const RECIPROCAL_SECTIONS: readonly SectionEntry[] = [
  { id: 'recip-bragg', chapterId: RECIPROCAL_CHAPTER_ID, title: s.sections.recipBragg, component: BraggSection },
  { id: 'recip-lattice', chapterId: RECIPROCAL_CHAPTER_ID, title: s.sections.recipLattice, component: ReciprocalLatticeSection },
  { id: 'recip-ewald', chapterId: RECIPROCAL_CHAPTER_ID, title: s.sections.recipEwald, component: EwaldSection },
  { id: 'recip-brillouin', chapterId: RECIPROCAL_CHAPTER_ID, title: s.sections.recipBrillouin, component: BrillouinSection },
  { id: 'recip-structure-factor', chapterId: RECIPROCAL_CHAPTER_ID, title: s.sections.recipStructureFactor, component: StructureFactorSection }
]
