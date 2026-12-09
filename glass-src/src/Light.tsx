import { useEffect, useRef } from 'react'

import LiquidChrome from '@/components/LiquidChrome/LiquidChrome'

// The moving light lives only behind the glass. One picture as tall as the page scrolls with it and is cut
// to the shapes of the cards (every `data-pane` element), so the page around them stays black and the
// light inside a card travels with the card. A card that sticks while the page scrolls carries its own light.
const CHROME = { interactive: false, color: '#1d4fd0', exposure: 0.38, roughness: 0.75, speed: 0.045, amplitude: 0.14, frequencyX: 2.2, frequencyY: 2.2, detail: 3 } as const

/** The light of one card alone: fills its positioned parent. */
export function OwnLight({ radius }: { radius: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ clipPath: `inset(0 round ${radius}px)` }}>
      <LiquidChrome {...CHROME} />
    </div>
  )
}

export function Light() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const layer = ref.current
    if (!layer) return
    let raf = 0
    let last = ''
    const frame = () => {
      raf = requestAnimationFrame(frame)
      let path = ''
      const o = layer.getBoundingClientRect()
      for (const pane of document.querySelectorAll<HTMLElement>('[data-pane]:not([data-own-light])')) {
        const b = pane.getBoundingClientRect()
        if (b.bottom < 0 || b.top > window.innerHeight || b.width === 0) continue
        const r = Math.min(Number(pane.dataset.pane) || 0, b.width / 2, b.height / 2)
        const [x, y, w, h] = [b.left - o.left, b.top - o.top, b.width, b.height].map((v) => Math.round(v * 10) / 10)
        path += `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`
      }
      const clip = `path("${path || 'M0,0Z'}")`
      if (clip !== last) {
        last = clip
        layer.style.clipPath = clip
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10" style={{ clipPath: 'path("M0,0Z")' }}>
      <LiquidChrome {...CHROME} />
    </div>
  )
}
