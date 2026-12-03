# Incarico 24 — Sezione «Raggi X e legge di Bragg» (`recip-bragg`)

Filone B (Reticolo reciproco e diffrazione), prima sezione. Regole comuni: `incarichi/opus-cristallo-regole-sezioni.md`.
**Fonte**: dispensa §12 (r. 1353–1759): perché la diffrazione (r. 1366–1450), tubo a raggi X (r. 1453–1572), diffrattometro (r. 1573–1613), legge di Bragg (r. 1614–1759). Figure: `bragg`, `bragg_punti`, `spettro_x`, `livelli_x`, `lunghezze_onda`, `diffrattometro`.

## Che cosa deve capire lo studente
1. Serve λ ~ 1 Å, confrontabile con le distanze fra atomi: fotoni 12,4/E[keV], neutroni 0,286/√E[eV], elettroni 12,3/√E[eV].
2. Un singolo piano riflette specularmente a qualsiasi angolo (AC = DB); il picco nasce dall'interferenza fra piani successivi: cammino in più DE + EF = 2d sinθ, costruttiva se = nλ; θ si misura **dai piani** e nei diffrattogrammi l'ascissa è 2θ.
3. Gli ordini sono finiti (nλ ≤ 2d); l'ordine n sui piani (hkl) è il riflesso (nh nk nl) con d/n.
4. Molti piani rendono i picchi intensi e stretti (I ∝ n_piani², larghezza ∝ 1/n_piani).
5. Il tubo: continuo che parte da λ_min = hc/eV e righe Kα, Kβ fisse (dipendono solo dall'anodo), presenti solo se eV supera l'energia di legame della shell K (Cu: 8,98 keV), non basta superare E_Kα.

## Viste (2)
**Vista 1 — «Piani e raggi»** (Canvas 2D, principale): piani reticolari visti di lato (righe di atomi a distanza d), fascio incidente e diffuso a θ dai piani; sui due raggi riflessi da piani successivi le lettere C, D, E, F della figura `bragg` e il cammino in più DE + EF evidenziato; sotto, un **indicatore di fase**: le due onde in uscita sovrapposte (in fase / in opposizione) con 2d sinθ contro nλ. Slider θ; quando 2d sinθ = nλ il picco si accende con l'ordine n.
**Vista 2 — «Scansione θ:2θ»** (`viz/plot.ts`): intensità in funzione di 2θ per la famiglia scelta, con i picchi degli ordini n = 1, 2, 3… e il cursore che segue θ della vista 1; slider **numero di piani** N_p: altezza ∝ N_p² e larghezza ∝ 1/N_p (curva sin²(N_p·φ/2)/sin²(φ/2) con φ = 2π·2d sinθ/λ, dalla somma reticolare di `diffraction.ts`).

**Strumento — «Tubo a raggi X»** (pannello che sostituisce la vista 2 quando attivo): spettro I(λ) del tubo con tensione V (5–50 kV) e anodo Cu o Mo: continuo da λ_min (forma qualitativa, dichiarata nella `.foot`), righe Kα1, Kα2, Kβ con intensità 100 : 50 : 20 alle λ della tabella (r. 1528–1540), assenti sotto la soglia K; slider Z per Moseley E_Kα ≃ 10,2 eV·(Z−1)². **Primo da tagliare se il tempo stringe.**

## Parametri e preset
θ, d (Å), λ (Å, con preset Cu Kα1 1,5406, Cu Kβ 1,3922, Mo Kα1 0,7093), N_p. Preset principale **NaCl (200)**: d = 2,82 Å, λ = 1,54 Å (r. 1753–1759). All'apertura: NaCl (200) con θ lontano dal picco, così il primo gesto è cercarlo.

## Formula viva
2d sinθ = nλ (d in `dSpacing`, θ in `braggAngle`, λ in `lambda`), con sotto i due membri numerici; nello strumento, λ_min = hc/eV e E_Kα ≃ 10,2 eV·(Z−1)².

## Numeri da controllare a schermo
NaCl (200) con λ = 1,54 Å: θ = 15,85° (n = 1; la dispensa scrive 15,9 per doppio arrotondamento), 33,10° (n = 2), 55,00° (n = 3), nessun n = 4; angoli sempre a due decimali; λ_min 0,25 Å a 50 kV, 0,50 Å a 25 kV; a 8,5 kV nessuna riga del Cu; Moseley Cu 8,0 keV, Mo 17,1 keV.

## Da evitare
Misurare θ dalla normale; scrivere 12,3 keV o 12 600/kV; dire che cambiando V si spostano le righe.

## Aggiornamento dopo la revisione della fisica (02/12)
- Leggi «Vincoli di presentazione» nelle regole comuni.
- Righe del tubo: K_α1, K_α2, K_β come pedici.
- Mo: la soglia K va scritta «non data dalla dispensa».
- Il continuo del tubo è schematico e va dichiarato (r. 1520).
- L'ordine di Bragg si scrive n, e non va confuso con N = h² + k² + l².
