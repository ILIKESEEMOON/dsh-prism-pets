import { useEffect, useRef } from 'react'
import { mascotArt } from '../vendor/dual-mascot-rig.js'
import type { MascotId } from '../config.ts'

const kinds = {
  c1: 'clawd',
  k1: 'cat',
  d1: 'dragon',
  w1: 'whale',
} as const

export function MascotPreview({ id }: { readonly id: MascotId }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return
    context.clearRect(0, 0, canvas.width, canvas.height)
    if (id === 'minis') {
      mascotArt.drawMiniCrab(context, 'cowboy', 'idle', 8, 17, 3)
      return
    }
    mascotArt.drawMainActor(context, kinds[id], 'idle', 0, 8, 17, 3, { noShadow: true })
  }, [id])

  return <canvas ref={ref} width="96" height="84" aria-hidden="true" />
}
