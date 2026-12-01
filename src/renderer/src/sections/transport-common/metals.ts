/**
 * Preset dei metalli condivisi dalle sezioni del capitolo «Modelli di trasporto».
 * Densità e coefficienti di Hall dalla dispensa (Tab. 3.1, 3.2); τ ricavato da
 * τ = m/(ne²ρ) con la resistività del preset (Cu dalla dispensa, altri da Kittel).
 */
import { TRANSPORT_METALS, drudeRelaxationTime, type TransportMetal } from '../../physics/transport'

export const DEFAULT_METAL_ID = 'cu'

/** τ a temperatura ambiente del metallo, in fs. */
export function roomTemperatureTauFs(metal: TransportMetal): number {
  return drudeRelaxationTime(metal.densityM3, 1 / metal.resistivityOhmM) * 1e15
}

export const METAL_OPTIONS: readonly { readonly id: string; readonly label: string }[] = TRANSPORT_METALS.map((m) => ({
  id: m.id,
  label: `${m.name} (${m.symbol}, z = ${m.valence})`
}))

export function metalById(id: string | null): TransportMetal {
  return TRANSPORT_METALS.find((m) => m.id === id) ?? TRANSPORT_METALS.find((m) => m.id === DEFAULT_METAL_ID)!
}
