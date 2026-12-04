/**
 * Registro del capitolo «Cristallografia» (progetto.md «Capitolo 2»; dispensa «Struttura
 * cristallina» §§3–11). L'autore di ciascuna sezione tocca solo la sua riga: importa il
 * componente da `./<id>/…Section` e lo mette al posto di `null`. Gli id sono anche i nomi
 * delle cartelle delle sezioni.
 */
import { shellStrings as s } from '../strings'
import type { SectionEntry } from './types'
import { Bravais2DSection } from './crystal-bravais-2d/Bravais2DSection'
import { CellsSection } from './crystal-cells/CellsSection'
import { CubicHcpSection } from './crystal-cubic-hcp/CubicHcpSection'
import { StructuresSection } from './crystal-structures/StructuresSection'
import { MillerSection } from './crystal-miller/MillerSection'

export const CRYSTALLOGRAPHY_CHAPTER_ID = 'crystallography'

export const CRYSTALLOGRAPHY_SECTIONS: readonly SectionEntry[] = [
  { id: 'crystal-bravais-2d', chapterId: CRYSTALLOGRAPHY_CHAPTER_ID, title: s.sections.crystalBravais2d, component: Bravais2DSection },
  { id: 'crystal-cells', chapterId: CRYSTALLOGRAPHY_CHAPTER_ID, title: s.sections.crystalCells, component: CellsSection },
  { id: 'crystal-cubic-hcp', chapterId: CRYSTALLOGRAPHY_CHAPTER_ID, title: s.sections.crystalCubicHcp, component: CubicHcpSection },
  { id: 'crystal-structures', chapterId: CRYSTALLOGRAPHY_CHAPTER_ID, title: s.sections.crystalStructures, component: StructuresSection },
  { id: 'crystal-miller', chapterId: CRYSTALLOGRAPHY_CHAPTER_ID, title: s.sections.crystalMiller, component: MillerSection }
]
