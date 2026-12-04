/**
 * Avanzamento 0 → 1 dell'animazione «Trasla per tutti gli R» (copia di quello della sezione
 * «Reticolo, base e reticoli di Bravais 2D»). Riparte quando cambia `key`; con key < 0 resta
 * fermo a 1. Con `prefers-reduced-motion` salta subito alla fine. Nessun ciclo a riposo.
 */
import { useEffect, useState } from 'react'
import { easeInOutCubic, useReducedMotion } from '../../ui/motion'

export function useToolProgress(key: number, duration: number): number {
  const reduced = useReducedMotion()
  const [state, setState] = useState<{ readonly key: number; readonly u: number }>({
    key,
    u: key < 0 || reduced ? 1 : 0
  })
  useEffect(() => {
    if (key < 0 || reduced) return
    let raf = 0
    const t0 = performance.now()
    setState({ key, u: 0 })
    const step = (now: number): void => {
      const v = Math.min(1, (now - t0) / duration)
      setState({ key, u: easeInOutCubic(v) })
      if (v < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key, duration, reduced])
  if (key < 0 || reduced) return 1
  return state.key === key ? state.u : 0
}
