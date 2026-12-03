/**
 * Stringhe del laboratorio di sviluppo `#lab-cristallo` (solo in sviluppo, incarico 18).
 */
import type { GuideContent } from '../ui/GuidePanel'

export const labStrings = {
  title: 'Laboratorio dei componenti di cristallografia',
  subtitle: 'Solo in sviluppo (#lab-cristallo). Geometria e picchi da physics/ (lattice.ts, structures.ts, diffraction.ts).',
  back: 'Torna all’app',
  viewer: {
    tag: 'CrystalViewer3D',
    ariaLabel: 'Visore 3D: cella FCC, vettori primitivi, piano di Miller e ottaedro troncato',
    resetView: 'Vista iniziale',
    webglUnavailable: 'WebGL non è disponibile: il visore 3D non può essere mostrato.',
    loading: 'Caricamento del visore 3D…',
    autoRotate: 'Rotazione',
    hint: 'trascina per ruotare · rotella per lo zoom · maniglia lungo x',
    modes: { cell: 'Cella FCC', ws: 'WS del BCC', bz: '1ª zona del FCC' },
    modesLabel: 'Scena 3D',
    contact: 'Sfere al contatto',
    latticeConstant: 'Costante reticolare a',
    handleAria: 'Intercetta del piano lungo x, in unità di a'
  },
  direct: {
    tag: 'LatticeView2D · diretto',
    ariaLabel: 'Reticolo diretto obliquo con a₁ e a₂ trascinabili',
    a1Handle: 'Estremo di a₁',
    a2Handle: 'Estremo di a₂',
    wave: 'Onda exp(iG·r) e piani',
    waveLabel: 'onda e^{iG·r}'
  },
  reciprocal: {
    tag: 'LatticeView2D · reciproco',
    ariaLabel: 'Reticolo reciproco con b₁, b₂, zone di Brillouin 1–3 e cerchio di Ewald',
    kHandle: 'Coda del vettore k (centro del cerchio di Ewald)'
  },
  plot: {
    tag: 'plot.ts · diffrattogramma del Si',
    ariaLabel: 'Diffrattogramma di polvere del Si con Cu Kα1, estinzioni e righe Kβ',
    xLabel: '2θ',
    yLabel: 'I ∝ |S_G|^2·m',
    hint: 'altezze |S_G|²·molteplicità, senza fattore di forma'
  },
  log: {
    title: 'Eventi',
    hover: 'hover',
    pick: 'clic',
    handle: 'maniglia',
    snap: 'aggancio',
    none: '—'
  },
  highlight: { label: 'Evidenzia', none: 'nessuna' }
} as const

/** Testi di prova della scheda guida (solo per vedere il componente). */
export const labGuide: GuideContent = {
  title: 'Guida (prova)',
  idea: [
    'Un reticolo è l’insieme dei punti $\\htmlData{q=a}{\\mathbf{R}} = n_1\\htmlData{q=a}{\\mathbf{a}_1} + n_2\\htmlData{q=a}{\\mathbf{a}_2}$; il reciproco è fatto dei vettori $\\mathbf{G}$ con $e^{i\\mathbf{G}\\cdot\\mathbf{R}} = 1$.'
  ],
  parameters: [
    'Trascinando gli estremi di $\\htmlData{q=a}{\\mathbf{a}_1}$ e $\\htmlData{q=a}{\\mathbf{a}_2}$ cambia il reticolo diretto e, a destra, il reciproco; il vettore $\\htmlData{q=k}{\\mathbf{k}}$ fissa il cerchio di Ewald di raggio $2\\pi/\\htmlData{q=lambda}{\\lambda}$.',
    'Nel visore 3D la maniglia sposta l’intercetta del piano lungo x: con intercette 1, 1, 1 il piano è il $\\htmlData{q=hkl}{(111)}$.'
  ],
  tryThis: [
    'Porta $\\htmlData{q=a}{\\mathbf{a}_2}$ a 90° o a 120° da $\\htmlData{q=a}{\\mathbf{a}_1}$: la maniglia si aggancia.',
    'Passa con il mouse sui termini colorati: si accendono gli oggetti della stessa grandezza.'
  ],
  details: [
    {
      heading: 'Reciproco in 2D',
      paragraphs: ['$\\mathbf{a}_i\\cdot\\mathbf{b}_j = 2\\pi\\delta_{ij}$ (dispensa, r. 1824–1828).']
    }
  ],
  foot: 'Testi di prova del laboratorio: non sono contenuti di una sezione.'
}
