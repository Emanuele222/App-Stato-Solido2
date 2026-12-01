/**
 * Testi della sezione «Gas di Fermi e Fermi–Dirac» (dispense Riva, cap. 3, §§3.3–3.4).
 * RichText interpreta solo testo e LaTeX fra $…$: niente Markdown.
 */
import type { GuideStrings } from '../transport-common/ui'

export const strings = {
  chapter: 'Modelli di trasporto',
  title: 'Gas di Fermi e Fermi–Dirac',
  toolsLabel: 'Che cosa mostra il secondo grafico',
  asideLabel: 'Formula viva e guida alla sezione',

  modes: {
    distribution: 'Distribuzione',
    heat: 'Calore specifico'
  },
  modeTitles: {
    distribution: 'g(E), f(E) e il potenziale chimico μ(T)',
    heat: 'Calore specifico elettronico: Sommerfeld contro Drude, e γ misurato'
  },

  params: { temperatureK: 'Temperatura T' },
  presets: { label: 'Metallo', free: '—' },
  quick: {
    label: 'Temperature rapide',
    room: '300 K',
    tf10: 'T_F/10',
    tf4: 'T_F/4'
  },

  kScene: {
    tag: 'Stati nello spazio k (sezione k_z = 0)',
    hint: 'Stati permessi a passo $2\\pi/L$ (schematico), pieni secondo $f(E)$',
    aria: 'Sezione dello spazio dei vettori d’onda: stati occupati dentro il cerchio di Fermi, buccia termica attorno al bordo',
    kF: 'k_F',
    shell: 'buccia ±2k_BT',
    schematic: 'passo esagerato: nel cristallo ~10⁷ stati per k_F'
  },

  distScene: {
    tag: 'Densità degli stati e occupazione',
    hint: 'Solo gli elettroni entro qualche $k_BT$ da $\\mu$ sentono la temperatura',
    aria: 'Grafico di g(E), della distribuzione di Fermi–Dirac f(E) e del prodotto g(E)f(E) in funzione di E/E_F',
    legendAria: 'Legenda del grafico della distribuzione',
    legendG: '$g(E)$',
    legendF: '$f(E)$',
    legendGF: '$g(E)f(E)$ (elettroni)',
    legendStep: '$f$ a $T = 0$',
    legendMu: '$\\mu$ esatto',
    legendMuS: '$\\mu$ di Sommerfeld',
    xLabel: 'E/E_F',
    yLabel: 'g/g(E_F), f'
  },

  heatScene: {
    tag: 'Calore specifico elettronico e massa termica',
    hint: '$C_{\\mathrm{el}}$ per elettrone in unità di $k_B$; a destra $\\gamma$ misurato contro elettroni liberi',
    aria: 'Calore specifico elettronico in funzione di T/T_F e confronto fra gamma misurato e teorico per otto metalli',
    legendAria: 'Legenda del grafico del calore specifico',
    legendExact: 'esatto (Fermi–Dirac)',
    legendLinear: '$(\\pi^2/2)\\,T/T_F$',
    legendDrude: 'Drude $3/2$',
    legendExp: '$\\gamma$ misurato',
    legendFree: '$\\gamma$ elettroni liberi',
    xLabel: 'T/T_F',
    yLabel: 'C_el/Nk_B',
    gammaTitle: 'γ [mJ mol⁻¹ K⁻²] e m*/m'
  },

  formula: {
    title: 'Formula viva',
    aria: 'Distribuzione di Fermi–Dirac e potenziale chimico dello sviluppo di Sommerfeld'
  },

  values: {
    metal: 'Metallo',
    fermi: 'Sfera di Fermi',
    energy: 'Energia di Fermi',
    speed: 'Velocità di Fermi',
    thermal: 'Scala termica',
    mu: 'Potenziale chimico',
    energyPer: 'Energia media',
    heat: 'Calore specifico',
    gamma: 'Coefficiente γ'
  },

  guide: {
    title: 'Guida alla sezione',
    blocks: [
      {
        heading: 'L’idea',
        paragraphs: [
          'Sostituiamo la statistica classica con quella di Fermi–Dirac. Ogni $\\mathbf k$ permesso ospita due elettroni, quindi a $T = 0$ gli elettroni riempiono una sfera di raggio $\\htmlData{q=k}{k_F}$ fino all’energia $\\htmlData{q=EF}{E_F}$: anche allo zero assoluto i più veloci viaggiano a $v_F \\sim 10^6$ m/s. Scaldando, solo la sottile buccia di larghezza $\\sim k_B\\htmlData{q=T}{T}$ attorno a $\\htmlData{q=EF}{\\mu}$ cambia occupazione: il resto della sfera è bloccato dal principio di Pauli.'
        ]
      },
      {
        heading: 'Come intervengono i parametri',
        paragraphs: [
          'Il metallo fissa $\\htmlData{q=n}{n}$ e quindi $\\htmlData{q=k}{k_F} = (3\\pi^2 \\htmlData{q=n}{n})^{1/3}$, $\\htmlData{q=EF}{E_F}$ e $T_F$. $\\htmlData{q=T}{T}$ arrotonda il gradino di $f(E)$ su qualche $k_B\\htmlData{q=T}{T}$, abbassa leggermente $\\htmlData{q=EF}{\\mu}$ e fa crescere il calore specifico in modo lineare, $C_{\\mathrm{el}} \\propto \\htmlData{q=T}{T}/T_F$. La scala arriva a $40\\,000$ K, ben oltre la fusione, solo per rendere visibile ciò che a $300$ K è un dettaglio dell’1 %.'
        ]
      },
      {
        heading: 'Cosa provare',
        paragraphs: [
          'Premi «300 K»: il gradino è quasi intatto, perché $k_B\\htmlData{q=T}{T}/\\htmlData{q=EF}{E_F} \\approx 0{,}004$ nel rame. Sali a $T_F/4$: confronta $\\htmlData{q=EF}{\\mu}$ esatto con lo sviluppo di Sommerfeld e guarda dove iniziano a separarsi. In «Calore specifico» confronta la retta di Sommerfeld con il $3/2$ di Drude, e i $\\gamma$ misurati con quelli degli elettroni liberi: il rapporto è la massa termica $m^*/m$ ($\\approx 1{,}4$ nel rame).'
        ]
      }
    ],
    detailsTitle: 'Dettagli formali',
    details: [
      {
        heading: 'Contare gli stati (§3.3.2)',
        paragraphs: [
          'Con le condizioni di Born–von Kármán $\\mathbf k = (2\\pi/L)\\mathbf n$: ogni stato occupa $(2\\pi)^3/V$ nello spazio $\\mathbf k$ e ospita due spin. Gli stati entro la sfera di raggio $k$ sono $Vk^3/3\\pi^2$; derivando in $E = \\hbar^2k^2/2m$ si ottiene $g(E) \\propto \\sqrt E$ (eq. 3.3.5) e, imponendo $N$ elettroni, $E_F = (\\hbar^2/2m)(3\\pi^2 n)^{2/3}$.'
        ]
      },
      {
        heading: 'Da dove viene Fermi–Dirac (§3.4.1)',
        paragraphs: [
          'Minimizzando $F = U - TS$ a $N$ fissato, con $S = k_B\\ln W$ e $W = \\prod_i \\binom{g_i}{\\nu_i}$ (al più un elettrone per stato), il moltiplicatore di Lagrange è il potenziale chimico e l’occupazione media è $f = 1/(e^{(E-\\mu)/k_BT} + 1)$. Vale $f(\\mu) = 1/2$ a ogni $T$; per $E - \\mu \\gg k_BT$ si ritrova la coda di Maxwell–Boltzmann.'
        ]
      },
      {
        heading: 'Lo sviluppo di Sommerfeld (§3.4.3)',
        paragraphs: [
          'Per $k_BT \\ll \\mu$: $\\int_0^\\infty H f\\,\\mathrm{d}E = \\int_0^\\mu H\\,\\mathrm{d}E + \\tfrac{\\pi^2}{6}(k_BT)^2H\'(\\mu) + O(T^4)$. Con $H = g$ si ricava $\\mu(T)$, con $H = Eg$ l’energia $U = \\tfrac35 NE_F[1 + \\tfrac{5\\pi^2}{12}(k_BT/E_F)^2]$ e quindi $C_{\\mathrm{el}} = \\tfrac{\\pi^2}{2}Nk_B T/T_F$. La sezione calcola anche $\\mu$ e $C_{\\mathrm{el}}$ esatti, risolvendo numericamente $\\int g f\\,\\mathrm{d}E = N$.'
        ]
      },
      {
        heading: 'Perché C_el è così piccolo',
        paragraphs: [
          'Solo $\\sim N k_BT/E_F$ elettroni si «scongelano» e ciascuno assorbe $\\sim k_BT$: $\\Delta U \\sim N(k_BT)^2/E_F$, quindi $C \\sim Nk_B\\,T/T_F$, un centesimo del $\\tfrac32 Nk_B$ di Drude a temperatura ambiente. Nell’argento a $300$ K: $C_{\\mathrm{el}} \\approx 0{,}023\\,Nk_B$.'
        ]
      }
    ],
    foot: 'Fonte: dispense Riva, cap. 3, §§3.3–3.4 e Tab. 3.2. $\\gamma$ misurato del Cu dalla dispensa (§3.4.4), degli altri metalli da Kittel, cap. 6, Tab. 2. Lo spazio k è una sezione 2D della sfera 3D, con passo fra gli stati enormemente ingrandito.'
  } satisfies GuideStrings
} as const
