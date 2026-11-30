# Piano del capitolo «Modelli di trasporto» (Drude e Sommerfeld)

Capitolo di Carlo Alberto Riva. Documento di riferimento per chi lavora sul capitolo, nello spirito di `piano-fononi.md`.

**Fonte unica**: cap. 3 «Il gas di elettroni liberi» delle dispense di C. A. Riva, estratto in `materiale/trasporto/riferimento-formule.md`. Integrazioni da Kittel (cap. 6) solo dove la dispensa non dà il numero, sempre dichiarate in una nota `.foot` a fondo scheda.

**Convivenza**: non si toccano `progetto.md`, `CLAUDE.md`, `AGENTS.md`, `incarichi/`, `.claude/`, né le sezioni di «Teoria delle bande» e «Fononi». I file comuni sono estesi solo in coda e in modo retrocompatibile:
- `physics/constants.ts`: aggiunte `E_CHARGE_C`, `ME_KG`, `BOHR_RADIUS_M` (CODATA 2018);
- `physics/index.ts`: `export * from './transport'`;
- `ui/theme.ts`: grandezze nuove `tau`, `Efield`, `B`, `n`, `sigma` e toni derivati `heatCurrent` (da T) ed `emptiedStates` (da E_F);
- `sections/registry.ts`, `strings.ts`, `home/`: capitolo `transport` attivo, sesto riquadro della schermata iniziale.

## Principi
Stessi del progetto: lavagna scura, **un colore = una grandezza**, formule vive con `\htmlData{q=…}`, transizioni interpolate, `prefers-reduced-motion`, al massimo due viste principali, scheda guida in 4 parti (*L’idea*, *Come intervengono i parametri*, *Cosa provare*, *Dettagli formali* richiudibile). Unità SI nel trasporto (n in m⁻³, τ in fs a schermo, 𝓔 in V/m), energie in eV.

Colori: 𝓔 `Efield` (ciano chiaro), B `B` (lilla), τ e ℓ `tau` (sabbia), n `n` (rosa salmone), σ, ρ, j `sigma` (albicocca); riusati T, E_F (anche μ e superficie di Fermi), k, v (v_d, v_F), C_V (c_el, γ), E_k (riferimento classico di Drude, grigio).

## Fisica (`physics/transport.ts`, test in `transport.test.ts`)
Drude: sopravvivenza e^{−t/τ}, v_d, transitorio 1 − e^{−t/τ}, σ, τ da σ, v_th, ℓ, κ cinetica, L di Drude e di Sommerfeld, R_H, V_H, ω_cτ, r_s. Gas di Fermi: k_F, E_F, v_F, T_F, g(E), P₀, B; Fermi–Dirac e −∂f/∂E; μ e U con lo sviluppo di Sommerfeld e **esatti** (bisezione sull'integrale di Fermi); C_el esatto e lineare; γ_FEG, m*; C/T = γ + βT². Sommerfeld: δk, frazione non compensata δk/k_F, κ, bilancio degli errori di Drude. Test sui numeri delle Tab. 3.1 e 3.2 e degli esempi del capitolo.

## Le quattro sezioni

### 1 — Drude: urti e legge di Ohm (`sections/transport-drude/`, §§3.2.1–3.2.3)
- **Viste**: (1) gas di elettroni in 2D fra ioni fermi: voli liberi con urti casuali (probabilità dt/τ), accelerati da 𝓔; un elettrone marcato lascia la traccia degli archi; freccia della deriva media. La deriva è **ingrandita 10⁷ volte** (dichiarato a schermo). (2) ⟨v_x⟩(t)/v_d misurata sul gas animato contro 1 − e^{−t/τ} dall'accensione del campo, e istogramma dei tempi di volo contro e^{−t/τ}.
- **Parametri**: preset metallo (n, τ = mσ/ne²), τ, 𝓔, T.
- **Strumenti**: campo acceso/spento (transitorio), pausa.

### 2 — Effetto Hall (`sections/transport-hall/`, §3.2.4)
- **Viste**: (1) lastra vista dall'alto: corrente, B uscente, portatori deviati, accumulo di carica sui bordi, campo di Hall; transitorio fino all'equilibrio; segno dei portatori commutabile. (2) R_H della Tab. 3.1: −1/ne contro solido e liquido, con Be e Zn positivi.
- **Parametri**: metallo, I, B, spessore t.

### 3 — Gas di Fermi: sfera e Fermi–Dirac (`sections/transport-fermi-gas/`, §§3.3–3.4)
- **Viste**: (1) sezione dello spazio k: stati permessi (passo 2π/L, schematico), riempiti secondo f(E(k)), cerchio di raggio k_F e buccia termica. (2a) «Distribuzione»: g(E), f(E), g(E)f(E), μ esatto e di Sommerfeld, fascia ±k_BT. (2b) «Calore specifico»: C_el/Nk_B contro T/T_F (esatto, lineare, Drude 3/2) e γ_exp contro γ_FEG per tutti i metalli (m*/m).
- **Parametri**: metallo, T.

### 4 — Trasporto di Sommerfeld (`sections/transport-sommerfeld/`, §3.5)
- **Viste**: (1) sfera di Fermi traslata di δk (ingrandita, dichiarato), mezzaluna svuotata e riempita, velocità sulla superficie; transitorio all'accensione. (2) Drude contro Sommerfeld in scala logaritmica: c_el, v², c_el v², ℓ, κ, L, con i rapporti 80, 180, 0,46.
- **Parametri**: metallo, τ, 𝓔, T.

## Verifica a chiusura
`npm run typecheck`, `npm test`, `npm run build`; schermate a 1280×800 e 1100×800 di ogni sezione.
