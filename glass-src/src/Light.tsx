import { useEffect, useRef } from 'react'

import LiquidChrome from '@/components/LiquidChrome/LiquidChrome'

// The moving light lives only behind the glass. One picture is pinned to the viewport and cut
// to the shapes of the cards (every `data-pane` element), so the page around them stays black.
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
      for (const pane of document.querySelectorAll<HTMLElement>('[data-pane]')) {
        const b = pane.getBoundingClientRect()
        if (b.bottom < 0 || b.top > window.innerHeight || b.width === 0) continue
        const r = Math.min(Number(pane.dataset.pane) || 0, b.width / 2, b.height / 2)
        const [x, y, w, h] = [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 10) / 10)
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
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10" style={{ clipPath: 'path("M0,0Z")' }}>
      <LiquidChrome interactive={false} color="#5a6373" exposure={0.38} roughness={0.75} speed={0.045} amplitude={0.14} frequencyX={2.2} frequencyY={2.2} detail={3} />
    </div>
  )
}
