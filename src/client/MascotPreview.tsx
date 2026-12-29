import { useEffect, useRef } from 'react'
import { mascotArt } from '../vendor/dual-mascot-rig.js'
import type { MascotId } from '../config.ts'

// Center the visible pixels, including tails and ears, on a 32 × 32 grid.
const portraits = {
  c1: ['clawd', 8, 11],
  k1: ['cat', 7, 11],
  d1: ['dragon', 7, 11],
  w1: ['whale', 6, 10],
} as const

export function MascotPreview({ id }: { readonly id: MascotId }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (id === 'minis') {
      mascotArt.drawMiniCrab(context, 'wizard', 'idle', 16, 15, 2)
      mascotArt.drawMiniCrab(context, 'cowboy', 'idle', 5, 27, 2)
      mascotArt.drawMiniCrab(context, 'shades', 'idle', 27, 27, 2)
      return
    }
    const [kind, x, y] = portraits[id]
    mascotArt.drawMainActor(context, kind, 'idle', 0, x, y, 3, { noShadow: true })
  }, [id])

  return <canvas ref={ref} width="96" height="96" aria-hidden="true" />
}
