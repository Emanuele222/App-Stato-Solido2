import { lazy, Suspense, useEffect, useState, type JSX } from 'react'
import { HomeScreen } from './home/HomeScreen'
import { CHAPTERS, SECTIONS, UPCOMING_CHAPTERS } from './sections/registry'
import { shellStrings } from './strings'
import { useNavigationStore } from './ui/navigation'
import { AppShell } from './ui/shell'

// Laboratorio dei componenti di cristallografia (incarico 18): solo in sviluppo, con #lab-cristallo.
// In produzione import.meta.env.DEV è false e il modulo non entra nella build.
const CrystalLab = import.meta.env.DEV ? lazy(() => import('./dev/CrystalLab')) : null
const LAB_HASH = '#lab-cristallo'

function useLocationHash(): string {
  const [hash, setHash] = useState(() => (typeof window !== 'undefined' ? window.location.hash : ''))
  useEffect(() => {
    const onChange = (): void => setHash(window.location.hash)
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return hash
}

export function App(): JSX.Element {
  // All'avvio dell'applicazione mostrare la schermata iniziale (nessuna sezione attiva)
  const activeSectionId = useNavigationStore((s) => s.activeSectionId)
  const setActiveSectionId = useNavigationStore((s) => s.navigateTo)
  const hash = useLocationHash()

  if (CrystalLab && hash === LAB_HASH) {
    return (
      <Suspense fallback={null}>
        <CrystalLab />
      </Suspense>
    )
  }

  if (!activeSectionId) {
    return <HomeScreen onSelectSection={setActiveSectionId} />
  }

  const entry = SECTIONS.find((x) => x.id === activeSectionId && x.component)
  if (!entry || !entry.component) {
    return <HomeScreen onSelectSection={setActiveSectionId} />
  }
  const Section = entry.component

  return (
    <AppShell
      labels={shellStrings}
      chapters={CHAPTERS}
      upcoming={UPCOMING_CHAPTERS}
      activeSectionId={entry.id}
      onSelectSection={setActiveSectionId}
      onGoHome={() => setActiveSectionId(null)}
    >
      <Section />
    </AppShell>
  )
}
