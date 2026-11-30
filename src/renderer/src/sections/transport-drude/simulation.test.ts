/**
 * Il gas simulato riproduce le leggi di Drude (dispensa §3.2.1–3.2.2):
 * tempo medio fra urti τ, voli distribuiti come e^{−t/τ}, deriva media aτ.
 */
import { describe, expect, it } from 'vitest'
import { DrudeGas, flightHistogram } from './simulation'

describe('gas di Drude simulato', () => {
  it('voli liberi con media τ e distribuzione esponenziale', () => {
    const gas = new DrudeGas(800)
    const p = { tauVis: 0.2, vthVis: 0.4, accelVis: 0 }
    gas.reset(p)
    for (let i = 0; i < 300; i++) gas.step(1 / 60, p)
    // si scartano i primi voli (tutti partiti a t = 0) usando solo la media complessiva
    const mean = gas.flights.reduce((a, b) => a + b, 0) / gas.flights.length
    expect(gas.flights.length).toBeGreaterThan(3000)
    expect(mean).toBeGreaterThan(0.9)
    expect(mean).toBeLessThan(1.05)
    const h = flightHistogram(gas.flights, 10, 5)
    // densità in 0–0,5 τ vicina a (1 − e^{−0,5})/0,5 ≈ 0,787
    expect(h[0]).toBeGreaterThan(0.7)
    expect(h[0]).toBeLessThan(0.88)
  })

  it('a regime ⟨v_x⟩ = aτ, e il modello medio la segue', () => {
    const gas = new DrudeGas(3000)
    const p = { tauVis: 0.15, vthVis: 0.4, accelVis: 1.2 }
    gas.reset({ ...p, accelVis: 0 })
    gas.step(1 / 60, p)
    expect(gas.switches).toHaveLength(1)
    for (let i = 0; i < 400; i++) gas.step(1 / 60, p)
    const target = p.accelVis * p.tauVis
    expect(gas.modelVx).toBeCloseTo(target, 6)
    expect(Math.abs(gas.meanVx() - target)).toBeLessThan(0.25 * target)
  })

  it('senza campo la media resta nulla entro il rumore', () => {
    const gas = new DrudeGas(3000)
    const p = { tauVis: 0.2, vthVis: 0.4, accelVis: 0 }
    gas.reset(p)
    for (let i = 0; i < 120; i++) gas.step(1 / 60, p)
    expect(Math.abs(gas.meanVx())).toBeLessThan(0.03)
  })
})
