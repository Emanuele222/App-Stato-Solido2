/**
 * Testi della sezione «Trasporto di Sommerfeld» (dispense Riva, cap. 3, §3.5).
 * RichText interpreta solo testo e LaTeX fra $…$: niente Markdown.
 */
import type { GuideStrings } from '../transport-common/ui'

export const strings = {
  chapter: 'Modelli di trasporto',
  title: 'Trasporto di Sommerfeld',
  toolsLabel: 'Strumenti della scena di Sommerfeld',
  asideLabel: 'Formula viva e guida alla sezione',

  tools: {
    fieldOn: 'Campo acceso',
    fieldTitle: 'Accendi o spegni 𝓔: la sfera si sposta (o torna indietro) in un tempo ~τ'
  },

  params: {
    tauFs: 'Tempo di rilassamento τ',
    fieldVm: 'Campo elettrico 𝓔',
    temperatureK: 'Temperatura T'
  },

  presets: { label: 'Metallo', free: 'τ libero', note: 'τ = m/(ne²ρ) a temperatura ambiente' },

  sphereScene: {
    tag: 'Sfera di Fermi traslata dal campo (sezione k_z = 0)',
    hint: '$\\delta k$ ingrandito $3\\cdot 10^7$ volte',
    aria: 'Sfera di Fermi a riposo e traslata di delta k: mezzaluna di stati svuotati in coda e riempiti in testa',
    rest: 'a riposo',
    shifted: 'con 𝓔',
    front: 'stati riempiti',
    tail: 'stati svuotati',
    carriers: 'qui vive la corrente: pochi elettroni a v ≈ v_F',
    clamped: 'δk fuori scala: troncato',
    off: 'campo spento'
  },

  compareScene: {
    tag: 'Drude contro Sommerfeld: due errori che si compensano',
    hint: 'Rapporto Drude/Sommerfeld in scala logaritmica: 1 = accordo',
    aria: 'Rapporti fra le previsioni di Drude e di Sommerfeld per calore specifico, velocità al quadrato, prodotto, cammino libero, conducibilità termica e numero di Lorenz',
    legendAria: 'Legenda del confronto',
    over: 'Drude sovrastima',
    under: 'Drude sottostima',
    rows: {
      c: 'c_{el}',
      v2: '⟨v²⟩',
      cv2: 'c_{el}⟨v²⟩',
      ell: 'ℓ',
      kappa: 'κ',
      L: 'L = κ/σT'
    },
    expL: 'misure a 0 °C (Cu, Ag, Au, Zn)',
    axis: 'Drude / Sommerfeld'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Traslazione della sfera di Fermi δk = −e𝓔τ/ħ e conducibilità σ = ne²τ/m'
  },

  values: {
    shift: 'Traslazione',
    drift: 'Deriva',
    fermi: 'Velocità di Fermi',
    path: 'Cammino libero',
    kappa: 'Conducibilità termica',
    lorenz: 'Numero di Lorenz',
    budget: 'Errori di Drude'
  },

  guide: {
    title: 'Guida alla sezione',
    blocks: [
      {
        heading: 'L’idea',
        paragraphs: [
          'Con la dinamica semiclassica $\\hbar\\dot{\\mathbf k} = -e\\htmlData{q=Efield}{\\mathcal{E}}$ il campo sposta ogni $\\mathbf k$ della stessa quantità: l’intera sfera di Fermi trasla. Gli urti la riportano indietro e a regime si ferma a $\\htmlData{q=k}{\\delta k} = -e\\htmlData{q=Efield}{\\mathcal{E}}\\htmlData{q=tau}{\\tau}/\\hbar$. Ritroviamo $\\htmlData{q=sigma}{\\sigma} = \\htmlData{q=n}{n}e^2\\htmlData{q=tau}{\\tau}/m$, la stessa formula di Drude, ma il significato cambia: dentro la sfera ogni $+\\mathbf k$ è compensato da $-\\mathbf k$, e la corrente la porta solo la mezzaluna sul bordo.'
        ]
      },
      {
        heading: 'Come intervengono i parametri',
        paragraphs: [
          '$\\htmlData{q=Efield}{\\mathcal{E}}$ e $\\htmlData{q=tau}{\\tau}$ fissano $\\htmlData{q=k}{\\delta k}$: la frazione di elettroni non compensati è $\\htmlData{q=k}{\\delta k}/\\htmlData{q=k}{k_F} = v_d/\\htmlData{q=v}{v_F}$, circa $3\\cdot 10^{-9}$ nel rame a $1$ V/m, ma ciascuno viaggia a $\\htmlData{q=v}{v_F}$. $\\htmlData{q=T}{T}$ entra nel calore specifico e quindi in $\\kappa$, non in $\\htmlData{q=sigma}{\\sigma}$; il rapporto $L = \\kappa/\\htmlData{q=sigma}{\\sigma}\\htmlData{q=T}{T}$ resta universale.'
        ]
      },
      {
        heading: 'Cosa provare',
        paragraphs: [
          'Spegni e riaccendi il campo: la sfera si sposta e torna in un tempo $\\sim\\htmlData{q=tau}{\\tau}$, come la deriva di Drude. Nel grafico in basso guarda le prime due righe: Drude sbaglia $c_{\\mathrm{el}}$ per eccesso ($\\sim 80$ volte) e $\\langle v^2\\rangle$ per difetto ($\\sim 180$ volte). Nel prodotto, e quindi in $\\kappa$ e in $L$, gli errori si compensano e resta un fattore $9/2\\pi^2 \\approx 0{,}46$. Cambia $\\htmlData{q=T}{T}$: i due errori cambiano, il loro prodotto no.'
        ]
      }
    ],
    detailsTitle: 'Dettagli formali',
    details: [
      {
        heading: 'Pacchetti d’onda e validità (§3.5.1)',
        paragraphs: [
          'Un pacchetto con $\\mathbf k$ vicini a $\\mathbf k_0$ si muove alla velocità di gruppo $\\mathbf v_g = \\hbar^{-1}\\nabla_{\\mathbf k}E$ e obbedisce a $\\hbar\\dot{\\mathbf k} = -e(\\mathcal{E} + \\mathbf v_g\\times\\mathbf B)$. Per distinguere la buccia termica serve $\\Delta k \\ll k_F$, quindi $\\Delta x \\gg a$: il pacchetto copre molte celle, e i campi devono variare poco su quella scala (va bene per la luce visibile, non per i raggi X).'
        ]
      },
      {
        heading: 'La corrente della sfera traslata (§3.5.2)',
        paragraphs: [
          'Con $f(\\mathbf k) = f_0(\\mathbf k - \\delta\\mathbf k)$ e $\\mathbf v = \\hbar\\mathbf k/m$, il cambio di variabile $\\mathbf q = \\mathbf k - \\delta\\mathbf k$ dà $\\mathbf j = -\\tfrac{e\\hbar}{m}\\int\\tfrac{2\\,\\mathrm{d}^3q}{(2\\pi)^3}\\mathbf q f_0 - \\tfrac{e\\hbar\\,\\delta\\mathbf k}{m}\\int\\tfrac{2\\,\\mathrm{d}^3q}{(2\\pi)^3}f_0$: il primo integrale è nullo per simmetria, il secondo vale $n$. Quindi $\\mathbf j = ne^2\\tau\\mathcal{E}/m$ (eq. 3.5.3). In generale $\\sigma_{\\alpha\\beta} = \\tfrac{e^2\\tau}{4\\pi^3}\\int v_\\alpha v_\\beta(-\\partial f_0/\\partial E)\\,\\mathrm{d}^3k$: conta solo la superficie di Fermi.'
        ]
      },
      {
        heading: 'Wiedemann–Franz quantistico (§3.5.3)',
        paragraphs: [
          'Con $v \\to v_F$, $\\ell = v_F\\tau$ e $c_{\\mathrm{el}} = \\tfrac{\\pi^2}{2}nk_B\\,T/T_F$: $\\kappa = \\tfrac13 v_F^2\\tau c_{\\mathrm{el}} = \\tfrac{\\pi^2}{3}nk_B^2T\\tau/m$ e $L = \\tfrac{\\pi^2}{3}(k_B/e)^2 = 2{,}44\\cdot 10^{-8}\\ \\mathrm{W\\,\\Omega\\,K^{-2}}$, in ottimo accordo con le misure ($2{,}2$–$2{,}6$).'
        ]
      },
      {
        heading: 'Dove smette di funzionare',
        paragraphs: [
          'Attorno a $10$ K, nei campioni puri, $L$ misurato cala fino a dieci volte: lo scattering da fononi cambia di $\\sim k_BT$ l’energia (dissipa il calore) ma poco la direzione (dissipa poco la corrente), quindi $\\tau_{\\mathrm{el}} \\neq \\tau_{\\mathrm{th}}$. Restano inoltre senza risposta il segno positivo di $R_H$, gli isolanti e le masse termiche $m^* \\neq m$: servirà il potenziale periodico.'
        ]
      }
    ],
    foot: 'Fonte: dispense Riva, cap. 3, §3.5 (e §3.2.3 per i valori misurati di L). La scena è una sezione 2D della sfera 3D, con $\\delta k$ ingrandito $3\\cdot 10^7$ volte.'
  } satisfies GuideStrings
} as const
