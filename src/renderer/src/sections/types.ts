/**
 * Tipi del registro delle sezioni, in un file a parte perché i registri dei singoli
 * capitoli (`crystallography.ts`, `reciprocal.ts`) li importano senza passare da
 * `registry.ts` (niente import circolari).
 */
import type { ComponentType } from 'react'

export interface SectionEntry {
  readonly id: string
  readonly chapterId: string
  readonly title: string
  readonly component: ComponentType | null
}
