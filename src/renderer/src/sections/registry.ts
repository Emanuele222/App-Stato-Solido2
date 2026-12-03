/**
 * Indice di capitoli e sezioni, nell'ordine e con i nomi di progetto.md
 * («Capitolo 1 — Teoria delle bande»). Una sezione senza componente è
 * visibile ma non selezionabile.
 */
import type { NavChapter } from '../ui/shell'
import { shellStrings as s } from '../strings'
import type { SectionEntry } from './types'
import { NearlyFreeSection } from './nearly-free/NearlyFreeSection'
import { EmptyLatticeSection } from './empty-lattice/EmptyLatticeSection'
import { KronigPenneySection } from './kronig-penney/KronigPenneySection'
import { TightBindingSection } from './tight-binding/TightBindingSection'
import { TightBinding2DSection } from './tight-binding-2d/TightBinding2DSection'
import { KDotPSection } from './k-dot-p/KDotPSection'
import { PseudopotentialSection } from './pseudopotential/PseudopotentialSection'
import { RealBandsSection } from './real-bands/RealBandsSection'
import { PhononMonatomicSection } from './phonon-monatomic/PhononMonatomicSection'
import { PhononDiatomicSection } from './phonon-diatomic/PhononDiatomicSection'
import { Phonon3DSection } from './phonon-3d/Phonon3DSection'
import { PhononWavepacketSection } from './phonon-wavepacket/PhononWavepacketSection'
import { PhononQuantumSection } from './phonon-quantum/PhononQuantumSection'
import { PhononSpecificHeatSection } from './phonon-specific-heat/PhononSpecificHeatSection'
import { DrudeSection } from './transport-drude/DrudeSection'
import { HallSection } from './transport-hall/HallSection'
import { FermiGasSection } from './transport-fermi-gas/FermiGasSection'
import { SommerfeldSection } from './transport-sommerfeld/SommerfeldSection'
import { CRYSTALLOGRAPHY_SECTIONS } from './crystallography'
import { RECIPROCAL_SECTIONS } from './reciprocal'

// Il tipo sta in ./types perché i registri dei capitoli lo importano senza passare di qui.
export type { SectionEntry } from './types'

export const SECTIONS: readonly SectionEntry[] = [
  { id: 'empty-lattice', chapterId: 'bands', title: s.sections.emptyLattice, component: EmptyLatticeSection },
  { id: 'kronig-penney', chapterId: 'bands', title: s.sections.kronigPenney, component: KronigPenneySection },
  { id: 'nearly-free', chapterId: 'bands', title: s.sections.nearlyFree, component: NearlyFreeSection },
  { id: 'tight-binding', chapterId: 'bands', title: s.sections.tightBinding, component: TightBindingSection },
  { id: 'tight-binding-2d', chapterId: 'bands', title: s.sections.tightBinding2d, component: TightBinding2DSection },
  { id: 'k-dot-p', chapterId: 'bands', title: s.sections.kp, component: KDotPSection },
  { id: 'pseudopotential', chapterId: 'bands', title: s.sections.pseudopotential, component: PseudopotentialSection },
  { id: 'real-bands', chapterId: 'bands', title: s.sections.realBands, component: RealBandsSection },
  { id: 'phonon-monatomic', chapterId: 'phonons', title: s.sections.phononMonatomic, component: PhononMonatomicSection },
  { id: 'phonon-diatomic', chapterId: 'phonons', title: s.sections.phononDiatomic, component: PhononDiatomicSection },
  { id: 'phonon-3d', chapterId: 'phonons', title: s.sections.phonon3d, component: Phonon3DSection },
  { id: 'phonon-wavepacket', chapterId: 'phonons', title: s.sections.phononWavepacket, component: PhononWavepacketSection },
  { id: 'phonon-quantum', chapterId: 'phonons', title: s.sections.phononQuantum, component: PhononQuantumSection },
  { id: 'phonon-specific-heat', chapterId: 'phonons', title: s.sections.phononSpecificHeat, component: PhononSpecificHeatSection },
  { id: 'transport-drude', chapterId: 'transport', title: s.sections.transportDrude, component: DrudeSection },
  { id: 'transport-hall', chapterId: 'transport', title: s.sections.transportHall, component: HallSection },
  { id: 'transport-fermi-gas', chapterId: 'transport', title: s.sections.transportFermiGas, component: FermiGasSection },
  { id: 'transport-sommerfeld', chapterId: 'transport', title: s.sections.transportSommerfeld, component: SommerfeldSection },
  // Capitoli 2 e 3 (incarico 18): ciascun autore tocca solo il registro del suo capitolo
  ...CRYSTALLOGRAPHY_SECTIONS,
  ...RECIPROCAL_SECTIONS
]

export const CHAPTERS: readonly NavChapter[] = [
  {
    id: 'bands',
    title: s.chapters.bands,
    accentQuantity: 'E',
    sections: SECTIONS.filter((x) => x.chapterId === 'bands').map((x) => ({
      id: x.id,
      title: x.title,
      available: x.component !== null
    }))
  },
  {
    id: 'crystallography',
    title: s.chapters.crystallography,
    accentQuantity: 'a',
    sections: SECTIONS.filter((x) => x.chapterId === 'crystallography').map((x) => ({
      id: x.id,
      title: x.title,
      available: x.component !== null
    }))
  },
  {
    id: 'reciprocal-diffraction',
    title: s.chapters.reciprocal,
    accentQuantity: 'k',
    sections: SECTIONS.filter((x) => x.chapterId === 'reciprocal-diffraction').map((x) => ({
      id: x.id,
      title: x.title,
      available: x.component !== null
    }))
  },
  {
    id: 'phonons',
    title: s.chapters.phonons,
    accentQuantity: 'omega',
    sections: SECTIONS.filter((x) => x.chapterId === 'phonons').map((x) => ({
      id: x.id,
      title: x.title,
      available: x.component !== null
    }))
  },
  {
    id: 'transport',
    title: s.chapters.transport,
    accentQuantity: 'sigma',
    sections: SECTIONS.filter((x) => x.chapterId === 'transport').map((x) => ({
      id: x.id,
      title: x.title,
      available: x.component !== null
    }))
  }
]

export const UPCOMING_CHAPTERS: readonly string[] = s.upcoming

export type ChapterStatus = 'active' | 'upcoming'

export interface ChapterEntry {
  readonly id: string
  readonly title: string
  readonly status: ChapterStatus
  readonly sectionsCount?: number
  readonly defaultSectionId?: string
}

export const ALL_CHAPTERS: readonly ChapterEntry[] = [
  {
    id: 'bands',
    title: s.chapters.bands,
    status: 'active',
    sectionsCount: SECTIONS.filter((x) => x.chapterId === 'bands').length,
    defaultSectionId: 'empty-lattice'
  },
  {
    id: 'crystallography',
    title: s.chapters.crystallography,
    status: 'active',
    sectionsCount: SECTIONS.filter((x) => x.chapterId === 'crystallography').length,
    defaultSectionId: 'crystal-bravais-2d'
  },
  {
    id: 'reciprocal-diffraction',
    title: s.chapters.reciprocal,
    status: 'active',
    sectionsCount: SECTIONS.filter((x) => x.chapterId === 'reciprocal-diffraction').length,
    defaultSectionId: 'recip-bragg'
  },
  {
    id: 'phonons',
    title: s.chapters.phonons,
    status: 'active',
    sectionsCount: SECTIONS.filter((x) => x.chapterId === 'phonons').length,
    defaultSectionId: 'phonon-monatomic'
  },
  {
    id: 'semiconductors',
    title: s.upcoming[0],
    status: 'upcoming'
  },
  {
    id: 'transport',
    title: s.chapters.transport,
    status: 'active',
    sectionsCount: SECTIONS.filter((x) => x.chapterId === 'transport').length,
    defaultSectionId: 'transport-drude'
  }
]

export const DEFAULT_SECTION_ID = 'empty-lattice'
