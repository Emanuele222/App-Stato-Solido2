// Stringhe del guscio dell'app (barra laterale, capitoli). Ogni sezione ha il
// proprio file di stringhe in sections/<sezione>/strings.ts.
import { SECTIONS } from './sections/registry'

export const shellStrings = {
  appName: 'Stato Solido',
  appNote: 'nome provvisorio',
  navLabel: 'Capitoli e sezioni',
  upcomingTitle: 'In arrivo',
  unavailableHint: 'Sezione non ancora disponibile',
  openNav: 'Apri l’indice delle sezioni',
  closeNav: 'Chiudi l’indice delle sezioni',
  goHome: 'Torna alla schermata iniziale',
  // Calcolata a ogni lettura dal registro (che importa queste stringhe: niente valore fisso).
  get footnote(): string {
    const count = (chapterId: string): string => {
      const all = SECTIONS.filter((x) => x.chapterId === chapterId)
      const ready = all.filter((x) => x.component !== null).length
      return `${ready}/${all.length}`
    }
    return `Capitoli attivi: Teoria delle bande (${count('bands')}), Fononi (${count('phonons')}) e Modelli di trasporto (${count('transport')}).`
  },
  chapters: {
    bands: 'Teoria delle bande',
    phonons: 'Fononi',
    transport: 'Modelli di trasporto'
  },
  sections: {
    emptyLattice: 'Reticolo vuoto e schemi di zona',
    kronigPenney: 'Kronig–Penney',
    nearlyFree: 'Elettroni quasi liberi',
    tightBinding: 'Legami forti',
    tightBinding2d: 'Legami forti in 2D',
    kp: 'Metodo k·p',
    pseudopotential: 'Pseudopotenziale',
    realBands: 'Bande dei materiali veri',
    phononMonatomic: 'Catena monatomica e prima zona',
    phononDiatomic: 'Catena biatomica e luce IR',
    phonon3d: 'Rami 3D e cristalli reali',
    phononWavepacket: 'Pacchetti d’onda (fase e gruppo)',
    phononQuantum: 'Modi quantizzati e Umklapp',
    phononSpecificHeat: 'Calore specifico e Debye',
    transportDrude: 'Drude: urti e legge di Ohm',
    transportHall: 'Effetto Hall',
    transportFermiGas: 'Gas di Fermi e Fermi–Dirac',
    transportSommerfeld: 'Trasporto di Sommerfeld'
  },
  upcoming: ['Cristallografia', 'Reticolo reciproco e diffrazione', 'Semiconduttori']
} as const
