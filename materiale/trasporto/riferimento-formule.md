# Riferimento formule — capitolo «Modelli di trasporto»

Fonte unica: dispense di Fisica dello stato solido di Carlo Alberto Riva (Politecnico di Torino, corso del Prof. Di Fabrizio), **cap. 3 «Il gas di elettroni liberi»**. Questo file ne estrae formule, notazione e numeri usati dall'app; in caso di dubbio vale la dispensa. Integrazioni esterne (Kittel, *Introduzione alla fisica dello stato solido*, cap. 6) sono marcate **[Kittel]**.

## Notazione del capitolo

| Grandezza | Simbolo nell'app | Note |
|---|---|---|
| Densità elettronica | n | n = z·n_at; raggio r_s con (4/3)π r_s³ = 1/n |
| Carica e massa dell'elettrone | e, m | nelle formule di Drude m = m_e |
| Tempo di rilassamento | τ | probabilità di urto dt/τ |
| Campo elettrico | 𝓔 | la dispensa usa **E** grassetto; nell'app 𝓔 per non confonderlo con l'energia (stessa scelta della tabella «Notazione» di `progetto.md`) |
| Campo magnetico | B | |
| Velocità di deriva | v_d | |
| Velocità termica classica | v_th = √(3k_BT/m) | |
| Cammino libero medio | ℓ | Drude ℓ = v_th τ; Sommerfeld ℓ = v_F τ |
| Conducibilità, resistività | σ, ρ = 1/σ | |
| Conducibilità termica | κ | |
| Numero di Lorenz | L = κ/σT | |
| Coefficiente di Hall | R_H | |
| Grandezze di Fermi | k_F, E_F, v_F, T_F | |
| Potenziale chimico | μ | μ(0) = E_F |
| Distribuzione di Fermi–Dirac | f(E) | |
| Densità degli stati | g(E) | spin compreso |
| Calore specifico elettronico | C_el = γT, c_el per unità di volume | |
| Traslazione della sfera di Fermi | δk | |

## §3.2 Modello di Drude

- Ipotesi: elettroni liberi e indipendenti fra gli urti; urti istantanei che termalizzano; probabilità di urto dt/τ.
- Sopravvivenza senza urti: p_NC(t) = e^{−t/τ}; tempo medio fra urti ⟨t⟩ = τ; distribuzione senza memoria.
- Equazione del moto con gli urti: dp/dt = F − p/τ.
- Velocità di deriva (3.2.1): v_d = −eτ𝓔/m.
- Conducibilità (3.2.2): σ = ne²τ/m. Rame: σ = 5,96·10⁷ Ω⁻¹m⁻¹, n = 8,47·10²⁸ m⁻³ ⇒ τ ≈ 2,5·10⁻¹⁴ s.
- v_th = √(3k_BT/m) ≈ 1,2·10⁵ m/s a 300 K; ℓ = v_th τ ≈ 3 nm nel rame.
- v_d nel rame per 𝓔 = 1 V/m: ≈ 4,4·10⁻³ m/s.
- Fourier (3.2.3): j_q = −κ∇T; teoria cinetica (3.2.4): κ = (1/3) v² τ c_el = (1/3) v ℓ c_el.
- Drude: c_el = (3/2) n k_B ⇒ L = κ/σT = (3/2)(k_B/e)² = 1,11·10⁻⁸ W Ω K⁻² (3.2.5).
- L misurati a 0 °C: Cu 2,23; Ag 2,31; Au 2,35; Zn 2,31 (×10⁻⁸ W Ω K⁻²). L’accordo «perfetto» di Drude (2,24) nasceva da un fattore 2 sbagliato.
- Hall: m(dv/dt + v/τ) = −e(𝓔 + v × B); a regime 𝓔 = (m/ne²τ) j + (1/ne) j × B.
- R_H ≡ E_y/(jB) = −1/(ne) (3.2.7); R_H = V_H t/(IB). Lastra di Cu (t = 1 mm, I = 1 A, B = 1 T): |V_H| ≈ 74 nV. Magnetoresistenza nulla.

Tabella 3.1 (R_H in 10⁻¹¹ m³/C):

| Metallo | z | n [10²⁸ m⁻³] | −1/ne | solido | liquido |
|---|---|---|---|---|---|
| Na | 1 | 2,65 | −23,6 | −25 | −25,5 |
| Cu | 1 | 8,47 | −7,4 | −5,5 | −8,25 |
| Ag | 1 | 5,86 | −10,7 | −9,0 | −12,0 |
| Au | 1 | 5,90 | −10,6 | −7,2 | −11,8 |
| Be | 2 | 24,7 | −2,5 | +24,4 | −2,6 |
| Zn | 2 | 13,2 | −4,7 | +3,3 | −5 |
| Al | 3 | 18,1 | −3,5 | −3,5 | −3,9 |

## §3.3 Gas di Fermi a T = 0

- Condizioni di Born–von Kármán: k = (2π/L) n, volume per stato (2π)³/V, 2 elettroni per k.
- g(k) = V k²/π²; g(E) = (V/2π²)(2m/ħ²)^{3/2} √E (3.3.5); in d dimensioni g ∝ E^{(d−2)/2}.
- E_F = (ħ²/2m)(3π²n)^{2/3}, k_F = (3π²n)^{1/3} (3.3.7); v_F = ħk_F/m; T_F = E_F/k_B; g(E_F) = 3N/2E_F (3.3.8).
- U₀ = (3/5) N E_F; P₀ = (2/5) n E_F; B = (2/3) n E_F (Cu ≈ 64 GPa, misurato 137 GPa).

Tabella 3.2:

| Metallo | n [10²⁸ m⁻³] | k_F [Å⁻¹] | E_F [eV] | T_F [10⁴ K] | v_F [10⁶ m/s] |
|---|---|---|---|---|---|
| Na | 2,65 | 0,92 | 3,2 | 3,8 | 1,07 |
| K | 1,40 | 0,75 | 2,1 | 2,5 | 0,86 |
| Cu | 8,47 | 1,36 | 7,0 | 8,2 | 1,57 |
| Ag | 5,86 | 1,20 | 5,5 | 6,4 | 1,39 |
| Al | 18,1 | 1,75 | 11,7 | 13,5 | 2,03 |

## §3.4 Gas di Fermi a T > 0

- Fermi–Dirac (3.4.1): f(E) = 1/(e^{(E−μ)/k_BT} + 1); μ fissato da N = ∫ g f dE (3.4.2).
- Sviluppo di Sommerfeld (3.4.3): ∫ H f dE = ∫₀^μ H dE + (π²/6)(k_BT)² H′(μ) + O((k_BT/μ)⁴).
- μ(T) = E_F [1 − (π²/12)(k_BT/E_F)² − (π⁴/80)(k_BT/E_F)⁴ …] (3.4.4).
- U = (3/5) N E_F [1 + (5π²/12)(k_BT/E_F)² …] (3.4.5).
- C_el = (π²/2) N k_B T/T_F = γT (3.4.6); Drude 3/2 N k_B. Ag a 300 K: ≈ 0,023 N k_B.
- C/T = γ + βT². Rame: γ_exp ≈ 0,695 mJ mol⁻¹K⁻², γ_FEG = (π²/2) R/T_F ≈ 0,50 ⇒ m* ≈ 1,4 m; T* ≃ 3,8 K (contributi uguali; l’app ricava β = γ_exp/T*²).

## §3.5 Trasporto di Sommerfeld

- Velocità di gruppo v_g = (1/ħ)∇_k E; dinamica semiclassica ħ dk/dt = −e(𝓔 + v × B) (3.5.1); validità Δx ≫ a.
- ħ dδk/dt = −e𝓔 − ħδk/τ ⇒ δk = −e𝓔τ/ħ (3.5.2); f(k) = f₀(k − δk); |δk|/k_F = v_d/v_F ≈ 3·10⁻⁹ nel Cu a 1 V/m.
- σ = ne²τ/m (3.5.3), ma la corrente la portano gli elettroni della «mezzaluna» non compensata (frazione ~ δk/k_F, velocità ~ v_F).
- Tensore (3.5.4): σ_αβ = (e²τ/4π³) ∫ v_α v_β (−∂f₀/∂E) d³k.
- ℓ = v_F τ ≈ 39 nm nel Cu (13 volte Drude).
- κ = (1/3) v_F² τ c_el = (π²/3) n k_B² T τ/m (3.5.5); L = (π²/3)(k_B/e)² = 2,44·10⁻⁸ W Ω K⁻² (3.5.6).
- Compensazione: c_D/c_S = 3T_F/(π²T) ≈ 80, v_F²/v_th² = 2T_F/3T ≈ 180, prodotto 9/2π² ≈ 0,46.
- A bassa T (~10 K) L cala fino a ~10 volte: τ_el ≠ τ_th.

## Integrazioni esterne usate dall'app

- **[Kittel]** cap. 6 Tab. 3: resistività a 295 K (μΩ·cm) per i preset diversi dal rame: Na 4,75; K 7,19; Ag 1,61; Au 2,20; Be 3,25; Zn 5,92; Al 2,74. Servono solo a ricavare τ = m/(ne²ρ) nei preset.
- **[Kittel]** cap. 6 Tab. 2: γ sperimentale (mJ mol⁻¹K⁻²) per i metalli diversi dal rame: Na 1,38; K 2,08; Ag 0,646; Au 0,729; Be 0,17; Zn 0,64; Al 1,35.
