/**
 * Avanzamento 0 → 1 dell'animazione «Trasla per tutti gli R» (copia di quello della sezione
 * «Reticolo, base e reticoli di Bravais 2D»). Riparte quando cambia `key`; con key < 0 resta
 * fermo a 1. Con `prefers-reduced-motion` salta subito alla fine. Nessun ciclo a riposo.
 */
import { useEffect, useState } from 'react'
import { easeInOutCubic, useReducedMotion } from '../../ui/motion'

export function useToolProgress(key: number, duration: number): number {
  const reduced = useReducedMotion()
  const [u, setU] = useState(1)
  useEffect(() => {
    if (key < 0 || reduced) {
      setU(1)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const step = (now: number): void => {
      const v = Math.min(1, (now - t0) / duration)
      setU(easeInOutCubic(v))
      if (v < 1) raf = requestAnimationFrame(step)
    }
    setU(0)
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key, duration, reduced])
  return key < 0 ? 1 : u
}
