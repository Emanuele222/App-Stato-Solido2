/**
 * Schermata iniziale dell'applicazione didattica di Fisica dello Stato Solido.
 *
 * Mostra in alto il nome dell'app e una riga di presentazione, e sotto
 * la griglia regolare e centrata dei 5 macro-capitoli del corso nell'ordine:
 * 1. Teoria delle bande (attivo)
 * 2. Cristallografia (attivo)
 * 3. Reticolo reciproco e diffrazione (attivo)
 * 4. Fononi (attivo)
 * 5. Semiconduttori (in arrivo)
 * 6. Modelli di trasporto (attivo)
 */
import type { JSX } from 'react'
import { SECTIONS } from '../sections/registry'
import { shellStrings } from '../strings'
import { ActiveChapterCard } from './ActiveChapterCard'
import {
  getPhononPreviewCurves,
  getPhononRestingCurves,
  getPreviewCurves,
  getReciprocalPreviewCurves,
  getReciprocalRestingCurves,
  getRestingCurves,
  getTransportPreviewCurves,
  getTransportRestingCurves
} from './curves'
import { getCrystallographyPreview, getCrystallographyResting } from './crystalPreviews'
import { homeStrings } from './strings'
import { UpcomingChapterCard } from './UpcomingChapterCard'
import './home.css'

interface HomeScreenProps {
  readonly onSelectSection: (sectionId: string) => void
}

export function HomeScreen({ onSelectSection }: HomeScreenProps): JSX.Element {
  const bandsSections = SECTIONS.filter((s) => s.chapterId === 'bands').map((s) => ({
    id: s.id,
    title: s.title,
    available: s.component !== null
  }))
  const phononSections = SECTIONS.filter((s) => s.chapterId === 'phonons').map((s) => ({
    id: s.id,
    title: s.title,
    available: s.component !== null
  }))
  const transportSections = SECTIONS.filter((s) => s.chapterId === 'transport').map((s) => ({
    id: s.id,
    title: s.title,
    available: s.component !== null
  }))
  const crystalSections = SECTIONS.filter((s) => s.chapterId === 'crystallography').map((s) => ({
    id: s.id,
    title: s.title,
    available: s.component !== null
  }))
  const reciprocalSections = SECTIONS.filter((s) => s.chapterId === 'reciprocal-diffraction').map((s) => ({
    id: s.id,
    title: s.title,
    available: s.component !== null
  }))

  return (
    <div className="home-screen">
      <header className="home-header">
        <h1 className="home-title">{shellStrings.appName}</h1>
        <p className="home-subtitle">{homeStrings.appSubtitle}</p>
      </header>

      <main className="home-content">
        <div className="home-grid" role="list" aria-label="Macro-capitoli del corso">
          {/* 1. Teoria delle bande (attivo) */}
          <div role="listitem" className="home-grid-item">
            <ActiveChapterCard
              title={shellStrings.chapters.bands}
              sectionsCount={homeStrings.sectionsCountFor(bandsSections.length)}
              sections={bandsSections}
              onSelect={onSelectSection}
              getResting={getRestingCurves}
              getPreview={getPreviewCurves}
              accentQuantity="E"
            />
          </div>

          {/* 2. Cristallografia (attivo, incarico 18): miniature disegnate a mano, una per sezione */}
          <div role="listitem" className="home-grid-item">
            <ActiveChapterCard
              title={shellStrings.chapters.crystallography}
              sectionsCount={homeStrings.sectionsCountFor(crystalSections.length)}
              sections={crystalSections}
              onSelect={onSelectSection}
              getResting={getCrystallographyResting}
              getPreview={getCrystallographyPreview}
              accentQuantity="a"
            />
          </div>

          {/* 3. Reticolo reciproco e diffrazione (attivo, incarico 18): diffrattogramma del Si e curve */}
          <div role="listitem" className="home-grid-item">
            <ActiveChapterCard
              title={shellStrings.chapters.reciprocal}
              sectionsCount={homeStrings.sectionsCountFor(reciprocalSections.length)}
              sections={reciprocalSections}
              onSelect={onSelectSection}
              getResting={getReciprocalRestingCurves}
              getPreview={getReciprocalPreviewCurves}
              accentQuantity="k"
            />
          </div>

          {/* 4. Fononi (attivo) */}
          <div role="listitem" className="home-grid-item">
            <ActiveChapterCard
              title={shellStrings.chapters.phonons}
              sectionsCount={homeStrings.sectionsCountFor(phononSections.length)}
              sections={phononSections}
              onSelect={onSelectSection}
              getResting={getPhononRestingCurves}
              getPreview={getPhononPreviewCurves}
              accentQuantity="omega"
            />
          </div>

          {/* 5. Semiconduttori (in arrivo) */}
          <div role="listitem" className="home-grid-item">
            <UpcomingChapterCard
              id="semiconductors"
              title={shellStrings.upcoming[0]}
              sketchKind="semiconductors"
            />
          </div>

          {/* 6. Modelli di trasporto (attivo) */}
          <div role="listitem" className="home-grid-item">
            <ActiveChapterCard
              title={shellStrings.chapters.transport}
              sectionsCount={homeStrings.sectionsCountFor(transportSections.length)}
              sections={transportSections}
              onSelect={onSelectSection}
              getResting={getTransportRestingCurves}
              getPreview={getTransportPreviewCurves}
              accentQuantity="sigma"
            />
          </div>
        </div>
      </main>
    </div>
  )
}
