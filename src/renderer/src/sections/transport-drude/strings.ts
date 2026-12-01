/**
 * Testi della sezione «Drude: urti e legge di Ohm».
 * Fonte: dispense Riva, cap. 3, §§3.2.1–3.2.2 (e §3.2.5 per i limiti).
 * RichText interpreta solo testo e LaTeX fra $…$: niente Markdown.
 */
import type { GuideStrings } from '../transport-common/ui'

export const strings = {
  chapter: 'Modelli di trasporto',
  title: 'Drude: urti e legge di Ohm',
  toolsLabel: 'Strumenti della scena di Drude',
  asideLabel: 'Formula viva e guida alla sezione',

  tools: {
    fieldOn: 'Campo acceso',
    fieldTitle: 'Accendi o spegni il campo 𝓔 e guarda la deriva nascere (o spegnersi) in un tempo ~τ',
    reset: 'Ricomincia',
    resetTitle: 'Ridistribuisce gli elettroni a caso e azzera la storia'
  },

  params: {
    tauFs: 'Tempo di rilassamento τ',
    fieldVm: 'Campo elettrico 𝓔',
    temperatureK: 'Temperatura T'
  },

  presets: {
    label: 'Metallo',
    free: 'τ libero',
    note: 'τ = m/(ne²ρ) a temperatura ambiente'
  },

  playback: {
    group: 'Controlli dell’animazione del gas',
    play: 'Avvia',
    pause: 'Pausa',
    speedGroup: 'Velocità dell’animazione',
    reset: 'Ricomincia',
    reducedMotionBadge: 'Istantanea',
    reducedMotionTitle: 'Movimento ridotto attivo: la scena mostra un’istantanea ferma'
  },

  gasScene: {
    tag: 'Gas di elettroni di Drude',
    hint: 'Urti casuali con probabilità $\\mathrm{d}t/\\tau$; la deriva è ingrandita $10^7$ volte',
    aria: 'Animazione di elettroni che si muovono fra ioni fermi, urtano a caso e derivano lungo il campo',
    field: 'campo 𝓔',
    drift: 'deriva media',
    driftModel: 'v_d (Drude)',
    tagged: 'elettrone marcato',
    collision: 'urti',
    magnification: 'deriva ×10⁷',
    clamped: 'deriva fuori scala: troncata',
    off: 'campo spento',
    paused: 'in pausa'
  },

  driftScene: {
    tag: 'Velocità media ⟨vₓ⟩ e tempi di volo',
    hint: '⟨vₓ⟩ del gas contro l’equazione $\\dot{p} = F - p/\\tau$',
    historyTitle: '⟨vₓ⟩ negli ultimi 8τ',
    histTitle: 'Voli liberi',
    legendAria: 'Legenda del grafico della velocità media',
    legendSim: 'media del gas animato',
    legendModel: 'equazione di Drude',
    legendVd: '$v_d$ a regime',
    legendHist: 'voli misurati',
    legendExp: '$e^{-t/\\tau}/\\tau$',
    switchOn: 'acceso',
    switchOff: 'spento',
    xHistory: 't/τ (0 = adesso)',
    yHistory: '⟨vₓ⟩ [mm/s]',
    xHist: 't/τ',
    ariaHistory: 'Grafico della velocità media degli elettroni negli ultimi otto tempi di rilassamento',
    ariaHist: 'Istogramma dei tempi di volo libero confrontato con la legge esponenziale',
    noField: 'campo nullo: ⟨vₓ⟩ fluttua attorno a 0'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Velocità di deriva v_d = −eτ𝓔/m e conducibilità σ = ne²τ/m'
  },

  values: {
    metal: 'Metallo',
    drift: 'Deriva',
    conductivity: 'Conducibilità',
    current: 'Corrente',
    thermal: 'Moto termico',
    path: 'Cammino libero',
    ratio: 'Deriva / termico'
  },

  guide: {
    title: 'Guida alla sezione',
    blocks: [
      {
        heading: 'L’idea',
        paragraphs: [
          'Drude tratta gli elettroni di conduzione come un gas classico fra ioni fermi. Fra un urto e l’altro un elettrone accelera nel campo $\\htmlData{q=Efield}{\\mathcal{E}}$; a ogni urto riparte in una direzione casuale e dimentica il campo. Il bilancio fra spinta e urti dà una velocità media costante, la deriva $\\htmlData{q=v}{v_d}$, e quindi la legge di Ohm $\\htmlData{q=sigma}{j} = \\htmlData{q=sigma}{\\sigma}\\htmlData{q=Efield}{\\mathcal{E}}$.'
        ]
      },
      {
        heading: 'Come intervengono i parametri',
        paragraphs: [
          '$\\htmlData{q=tau}{\\tau}$ è il tempo medio fra due urti: più è lungo, più a lungo il campo spinge e più grandi sono $\\htmlData{q=v}{v_d}$ e $\\htmlData{q=sigma}{\\sigma}$. $\\htmlData{q=Efield}{\\mathcal{E}}$ scala la deriva in proporzione. $\\htmlData{q=T}{T}$ cambia solo l’agitazione termica $v_{\\mathrm{th}}$ e quindi il cammino libero $\\htmlData{q=tau}{\\ell}$, non la deriva: la conducibilità di Drude non dipende da $\\htmlData{q=T}{T}$ se $\\htmlData{q=tau}{\\tau}$ resta fisso. Il metallo fissa $\\htmlData{q=n}{n}$ e il $\\htmlData{q=tau}{\\tau}$ ricavato dalla resistività.'
        ]
      },
      {
        heading: 'Cosa provare',
        paragraphs: [
          'Spegni il campo e riaccendilo: la media del gas sale come $1 - e^{-t/\\tau}$ e raggiunge $\\htmlData{q=v}{v_d}$ dopo pochi $\\htmlData{q=tau}{\\tau}$, proprio come prevede $\\dot p = F - p/\\tau$. Confronta Rame e Berillio: il Be ha più elettroni ma $\\htmlData{q=tau}{\\tau}$ sei volte più corto. Guarda l’istogramma: i voli brevi sono i più frequenti, ma la media è comunque $\\htmlData{q=tau}{\\tau}$.'
        ]
      }
    ],
    detailsTitle: 'Dettagli formali',
    details: [
      {
        heading: 'Perché la media dei voli è τ (§3.2.1)',
        paragraphs: [
          'Con probabilità d’urto $\\mathrm{d}t/\\tau$ in ogni intervallo, la probabilità di sopravvivere senza urti fino a $t$ è $\\lim_{N\\to\\infty}(1 - t/\\tau N)^N = e^{-t/\\tau}$. Il tempo medio è $\\int_0^\\infty e^{-t/\\tau}\\mathrm{d}t = \\tau$. La legge è senza memoria: anche il tempo medio trascorso dall’ultimo urto vale $\\tau$, ed è per questo che la deriva è $a\\tau$ con $a = -e\\mathcal{E}/m$.'
        ]
      },
      {
        heading: 'L’equazione con gli urti (§3.2.2)',
        paragraphs: [
          'In $\\mathrm{d}t$ un elettrone sopravvive con probabilità $1 - \\mathrm{d}t/\\tau$ e guadagna $F\\,\\mathrm{d}t$; se urta riparte con impulso medio nullo. Quindi $p(t + \\mathrm{d}t) = (1 - \\mathrm{d}t/\\tau)(p + F\\mathrm{d}t)$, cioè $\\dot p = F - p/\\tau$: gli urti agiscono come un attrito. A regime $v_d = -e\\tau\\mathcal{E}/m$ e $\\sigma = ne^2\\tau/m$ (eq. 3.2.2). Per il rame $\\sigma = 5{,}96\\cdot 10^7\\ \\Omega^{-1}\\mathrm{m}^{-1}$ dà $\\tau \\approx 2{,}5\\cdot 10^{-14}$ s.'
        ]
      },
      {
        heading: 'Due ordini di grandezza da ricordare',
        paragraphs: [
          'A $1$ V/m nel rame $v_d \\approx 4{,}4$ mm/s, mentre $v_{\\mathrm{th}} \\approx 1{,}2\\cdot 10^5$ m/s: la deriva è $10^{-7}\\!-\\!10^{-8}$ volte il moto casuale, per questo la scena la ingrandisce. Il cammino libero $\\ell = v_{\\mathrm{th}}\\tau \\approx 3$ nm sembra dare ragione all’idea di urti contro gli ioni; vedremo con Sommerfeld che la velocità giusta è $v_F$ e che $\\ell$ è molto più lungo.'
        ]
      },
      {
        heading: 'Errore tipico',
        paragraphs: [
          'Il cammino libero non si calcola con $v_d$: gli urti avvengono anche senza campo, e con $v_d \\propto \\mathcal{E}$ si otterrebbe un $\\ell$ proporzionale al campo, che non ha senso fisico.'
        ]
      }
    ],
    foot: 'Fonte: dispense Riva, cap. 3, §§3.2.1–3.2.2. Resistività dei metalli diversi dal rame da Kittel, cap. 6, Tab. 3 (295 K). Il gas è in 2D per chiarezza; la scena ingrandisce la deriva di $10^7$ volte.'
  } satisfies GuideStrings
} as const
