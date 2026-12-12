import { useEffect, useRef, useState, type ReactNode } from 'react'

import { GlassButton } from '@/components/liquid-glass'

import { icons, Pane, PLAIN } from './App'
import { Light } from './Light'

// Where the videos are served from: the page's own folder, unless a build says otherwise.
const VID: string = import.meta.env.VITE_VID ?? '/publication/ravis/videos/'

const MUTED = 'text-[#a9b4c4]'
const LABEL = 'font-mono text-[11px] font-medium tracking-[0.16em] uppercase text-[#8b97a8]'
const PIGMENT = 'text-[#ff8a4c]'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

type V3 = [number, number, number]
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub3 = (a: V3, b: V3): V3 => add(a, b, -1)
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }


// ---------------------------------------------------------------------------------------------
// The subject of the page: a small scene as a point cloud, drawn fresh on a canvas. Every point
// has its own depth error along the ray of the camera that "saw" it; `noise` scales that error.

type Cloud = { pos: Float32Array; nrm: Float32Array; ray: Float32Array; err: Float32Array; shade: Float32Array; pale: Float32Array; n: number }

// A whale, as points on its surface: a tapering body, tail flukes, two pectoral fins and a small dorsal fin.
// x runs along the body (head at +x), y is up.
function buildCloud(): Cloud {
  let seed = 28003
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd())
  const pos: number[] = [], nrm: number[] = [], pale: number[] = []
  const put = (p: number[], n: number[], belly: number) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; pos.push(p[0], p[1], p[2]); nrm.push(n[0] / l, n[1] / l, n[2] / l); pale.push(belly) }
  const radius = (t: number) => 0.035 + 0.44 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.52)), 0.8)
  const spine = (t: number) => 0.1 * Math.sin(Math.PI * t) + 0.3 * t * t * t - 0.05
  const along = (t: number) => 1.35 - 2.9 * t
  for (let k = 0; k < 9500; ) {
    const t = rnd(), th = rnd() * 6.2832
    const r = radius(t)
    if (rnd() > r / 0.48) continue
    const cy = Math.cos(th), cz = Math.sin(th)
    const flat = cy < 0 ? 0.86 : 1 // a slightly flatter belly
    const dr = (radius(t + 0.01) - radius(t - 0.01)) / 0.02 / 2.9
    put([along(t), spine(t) + r * cy * flat, r * cz * 0.88], [dr, cy, cz], cy < -0.25 ? Math.min(1, (-cy - 0.25) * 2.2) * (t < 0.7 ? 1 : 0.4) : 0)
    k++
  }
  const tailY = spine(1)
  for (let k = 0; k < 1700; k++) {
    const side = k % 2 ? 1 : -1, u = Math.sqrt(rnd()), v = rnd()
    const up = k % 4 < 2 ? 1 : -1
    put([-1.5 - 0.42 * Math.pow(u, 1.4) - v * 0.34 * (1 - u * 0.85), tailY + 0.03 * u + up * 0.012, side * u * 0.74], [0.05, up, 0], 0)
  }
  for (let k = 0; k < 1300; k++) {
    const side = k % 2 ? 1 : -1, u = Math.sqrt(rnd()), v = rnd()
    const up = k % 4 < 2 ? 1 : -1
    put([0.62 - 0.55 * u - v * 0.26 * (1 - u * 0.75), -0.2 - 0.3 * u + up * 0.012, side * (0.3 + 0.62 * u)], [0, up, side * 0.5 * up], 0)
  }
  for (let k = 0; k < 350; k++) {
    const u = Math.sqrt(rnd()), v = rnd(), side = k % 2 ? 1 : -1
    const t = 0.66
    put([along(t) - 0.2 * u - v * 0.22 * (1 - u), spine(t) + radius(t) + 0.17 * u - 0.03, side * 0.012], [0, 0.2, side], 0)
  }
  const n = pale.length
  const ray = new Float32Array(3 * n), err = new Float32Array(n), shade = new Float32Array(n)
  const eye = [2.6, 1.2, 3.2], sun = unit([0.35, 0.85, 0.4])
  for (let i = 0; i < n; i++) {
    const d = [pos[3 * i] - eye[0], pos[3 * i + 1] - eye[1], pos[3 * i + 2] - eye[2]]
    const len = Math.hypot(d[0], d[1], d[2])
    ray[3 * i] = d[0] / len; ray[3 * i + 1] = d[1] / len; ray[3 * i + 2] = d[2] / len
    err[i] = gauss()
    shade[i] = (0.3 + 0.7 * Math.max(0, nrm[3 * i] * sun[0] + nrm[3 * i + 1] * sun[1] + nrm[3 * i + 2] * sun[2])) * (1 + 0.5 * pale[i])
  }
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), ray, err, shade, pale: new Float32Array(pale), n }
}

let cloud: Cloud | undefined

// An armchair, as points on the faces of its boxes: seat, back, two arms and four legs.
function buildChair(): Cloud {
  let seed = 4242
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd())
  // [centre x, y, z, size x, y, z]
  const boxes = [
    [0, -0.12, 0.04, 1.1, 0.26, 1.0], // seat
    [0, 0.5, -0.42, 1.1, 1.0, 0.2], // back
    [-0.64, 0.14, 0.02, 0.18, 0.6, 1.04], [0.64, 0.14, 0.02, 0.18, 0.6, 1.04], // arms
    [-0.58, -0.55, 0.42, 0.11, 0.62, 0.11], [0.58, -0.55, 0.42, 0.11, 0.62, 0.11], [-0.58, -0.55, -0.42, 0.11, 0.62, 0.11], [0.58, -0.55, -0.42, 0.11, 0.62, 0.11], // legs
  ]
  const pos: number[] = [], nrm: number[] = [], ray: number[] = [], err: number[] = [], shade: number[] = []
  const eye = [2.6, 1.2, 3.2], sun = unit([0.4, 0.8, 0.45])
  for (const [cx, cy, cz, sx, sy, sz] of boxes) {
    const size = [sx, sy, sz], centre = [cx, cy, cz]
    for (let axis = 0; axis < 3; axis++) {
      const a = (axis + 1) % 3, b = (axis + 2) % 3
      for (const sign of [-1, 1]) {
        const count = Math.round(size[a] * size[b] * 2100)
        for (let k = 0; k < count; k++) {
          const p = [...centre]
          p[axis] += (sign * size[axis]) / 2
          p[a] += (rnd() - 0.5) * size[a]
          p[b] += (rnd() - 0.5) * size[b]
          const n = [0, 0, 0]
          n[axis] = sign
          const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]], len = Math.hypot(d[0], d[1], d[2])
          pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); ray.push(d[0] / len, d[1] / len, d[2] / len)
          err.push(gauss())
          shade.push(0.36 + 0.64 * Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]))
        }
      }
    }
  }
  const n = err.length
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), ray: new Float32Array(ray), err: new Float32Array(err), shade: new Float32Array(shade), pale: new Float32Array(n), n }
}

let chair: Cloud | undefined

function PointCloud({ noise, className = '', subject = 'whale' }: { noise: () => number; className?: string; subject?: 'whale' | 'chair' }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const want = useRef(noise)
  want.current = noise
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const sits = subject === 'chair'
    const c = sits ? (chair ??= buildChair()) : (cloud ??= buildCloud())
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let visible = true
    let amp = want.current()
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    seen.observe(canvas)
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      if (!visible) return
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * ratio)
      const h = Math.round(canvas.clientHeight * ratio)
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      amp += (want.current() - amp) * 0.08
      const angle = sits ? (still ? 0.6 : 0.6 + time * 0.00022) : still ? -0.6 : -0.6 + 0.4 * Math.sin(time * 0.00035)
      const bob = still ? 0 : 0.05 * Math.sin(time * 0.0009)
      const ca = Math.cos(angle), sa = Math.sin(angle)
      const ct = Math.cos(0.36), st = Math.sin(0.36)
      const scale = sits ? Math.min(w, h) * 0.44 : Math.min(w * 0.235, h * 0.44)
      const dot = Math.max(1, ratio * (sits ? 1.9 : 1.25))
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < c.n; i++) {
        const e = c.err[i] * amp
        const x = c.pos[3 * i] + (sits ? 0 : 0.25) + c.ray[3 * i] * e
        const y = c.pos[3 * i + 1] + bob + c.ray[3 * i + 1] * e
        const z = c.pos[3 * i + 2] + c.ray[3 * i + 2] * e
        const rx = x * ca + z * sa
        const rz = z * ca - x * sa
        const ty = y * ct - rz * st
        const tz = rz * ct + y * st
        const persp = 3.4 / (3.4 - tz)
        const grey = Math.round(255 * Math.min(1, c.shade[i] * (0.72 + 0.2 * tz)))
        ctx.fillStyle = sits ? `rgb(${Math.min(255, grey + 40)},${Math.min(255, grey + 28)},${Math.min(255, grey + 14)})` : `rgb(${Math.round(grey * 0.8)},${Math.round(grey * 0.9)},${grey})`
        ctx.fillRect(w / 2 + rx * scale * persp, h / 2 - ty * scale * persp, dot, dot)
      }
    }
    frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); seen.disconnect() }
  }, [])
  return <canvas ref={ref} aria-hidden className={className} />
}

// How far the page has scrolled through an element: 0 when its top reaches the top of the window,
// 1 when its bottom leaves (or, with `pinned`, when its sticky child lets go).
function useProgress(pinned = false) {
  const ref = useRef<HTMLDivElement>(null)
  const [p, setP] = useState(0)
  useEffect(() => {
    let frame = 0
    const read = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const span = pinned ? box.height - window.innerHeight : box.height
      setP(clamp(-box.top / Math.max(1, span)))
    }
    const on = () => { frame ||= requestAnimationFrame(read) }
    read()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame) }
  }, [pinned])
  return [ref, p] as const
}

// Copy that fades up the first time it is scrolled to.
function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const seen = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { el.classList.add('in'); seen.disconnect() } }, { threshold: 0.15 })
    seen.observe(el)
    return () => seen.disconnect()
  }, [])
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}s` }}>{children}</div>
}

function Rule() {
  return <div aria-hidden className="h-px w-full bg-white/15" />
}

// "01 — IDEA", a hairline, then the headline.
function Head({ id, n, label, children }: { id: string; n: string; label: string; children: ReactNode }) {
  return (
    <Reveal className="flex flex-col gap-6">
      <div id={id} className="flex scroll-mt-20 items-center gap-4">
        <span className={`${LABEL} flex-none whitespace-nowrap`}>{n} — {label}</span>
        <Rule />
      </div>
      <h2 className="max-w-[820px] font-serif text-[clamp(32px,4.4vw,52px)] leading-[1.06] font-medium tracking-[-0.015em]">{children}</h2>
    </Reveal>
  )
}

function Em({ children }: { children: ReactNode }) {
  return <i className={PIGMENT}>{children}</i>
}

function Facts({ rows }: { rows: [string, string, string][] }) {
  return (
    <div className="flex flex-col">
      {rows.map(([label, what, value]) => (
        <div key={label} className="flex items-baseline gap-3 border-t border-white/15 py-2.5 last:border-b">
          <span className={`${LABEL} w-[130px] flex-none`}>{label}</span>
          <span className={`min-w-0 flex-1 text-[13px] ${MUTED}`}>{what}</span>
          <span className="font-mono text-[12.5px] font-semibold tabular-nums">{value}</span>
        </div>
      ))}
    </div>
  )
}

// A video that plays only while it is on screen. `crop` is the picture's width / height once the
// caption strip burnt into the file is cut off; our own captions go underneath instead.
function Clip({ file, crop, labels }: { file: string; crop: number; labels: string[] }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void video.play().catch(() => {})
      else video.pause()
    }, { threshold: 0.25 })
    seen.observe(video)
    return () => seen.disconnect()
  }, [])
  return (
    <figure className="flex flex-col gap-1.5">
      <div className="overflow-hidden rounded-[12px] bg-black" style={{ aspectRatio: crop }}>
        <video ref={ref} src={VID + file} loop muted playsInline preload="metadata" className="block w-full" />
      </div>
      <figcaption className="grid text-center text-[12px] font-medium text-[#a9b4c4]" style={{ gridTemplateColumns: `repeat(${labels.length}, 1fr)` }}>
        {labels.map((label) => (
          <span key={label} className={label.startsWith('RaViS') ? 'font-extrabold text-white' : ''}>
            {label}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}

function Arrow() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 flex-none rotate-90 text-[#8b97a8] min-[760px]:rotate-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}

function Node({ title, children, tone = 'plain' }: { title: string; children?: ReactNode; tone?: 'plain' | 'bad' | 'good' | 'key' }) {
  const tones = {
    plain: 'border-white/15 bg-white/[0.04]',
    bad: 'border-[#ff7a6b]/60 bg-[#ff7a6b]/[0.08]',
    good: 'border-[#7fe3a8]/60 bg-[#7fe3a8]/[0.08]',
    key: 'border-[#8fe4ff]/60 bg-[#8fe4ff]/[0.08]',
  }
  return (
    <div className={`flex min-w-0 flex-1 flex-col justify-center gap-1 rounded-[14px] border px-3.5 py-3 ${tones[tone]}`}>
      <div className="text-[14px] font-semibold leading-snug">{title}</div>
      {children && <div className={`text-[12.5px] leading-snug ${MUTED}`}>{children}</div>}
    </div>
  )
}

function Flow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[11px] font-semibold tracking-[1.6px] text-[#8b97a8]">{label}</div>
      <div className="flex flex-col items-stretch gap-2 min-[760px]:flex-row min-[760px]:items-stretch [&>svg]:self-center">{children}</div>
    </div>
  )
}

// One small scene, seen from a camera that drifts. Left: the source photo's points, with depth noise
// that swells and fades, splatted into the new view. Right: the same view without that step.
function IdeaFigure() {
  const left = useRef<HTMLCanvasElement>(null)
  const right = useRef<HTMLCanvasElement>(null)
  const middle = useRef<HTMLCanvasElement>(null)
  const over = useRef<HTMLCanvasElement>(null)
  const meter = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const a = left.current, b = right.current, c = middle.current, o = over.current
    const ca = a?.getContext('2d'), cb = b?.getContext('2d'), cc = c?.getContext('2d'), co = o?.getContext('2d')
    if (!a || !b || !c || !o || !ca || !cb || !cc || !co) return
    const W = 360, H = 240, SW = 240, SH = 160, TX = 0.42, TY = TX * H / W
    const CW = 600, CH = 400
    a.width = b.width = W
    a.height = b.height = H
    c.width = CW
    c.height = CH
    const L = unit([0.5, 1, 0.6])
    const balls = [[-0.9, 0.7, -0.6, 0.7, 1, 0.54, 0.3], [1.05, 0.5, 0.4, 0.5, 0.56, 0.89, 1]]
    const out = [0, 0, 0, 0]
    const ball = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, s: number[]) => {
      const cx = ox - s[0], cy = oy - s[1], cz = oz - s[2]
      const half = cx * dx + cy * dy + cz * dz
      const disc = half * half - (cx * cx + cy * cy + cz * cz - s[3] * s[3])
      if (disc < 0) return -1
      const t = -half - Math.sqrt(disc)
      return t > 1e-3 ? t : -1
    }
    // Colour and distance along a unit ray, written into `out`.
    const trace = (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) => {
      let t = 1e9, r = 0, g = 0, bl = 0, nx = 0, ny = 1, nz = 0, floor = false
      for (const s of balls) {
        const tb = ball(ox, oy, oz, dx, dy, dz, s)
        if (tb > 0 && tb < t) {
          t = tb
          nx = (ox + dx * t - s[0]) / s[3]; ny = (oy + dy * t - s[1]) / s[3]; nz = (oz + dz * t - s[2]) / s[3]
          r = s[4]; g = s[5]; bl = s[6]
        }
      }
      if (dy < 0) {
        const tf = -oy / dy
        if (tf < t) {
          t = tf; nx = 0; ny = 1; nz = 0; floor = true
          const dark = (Math.floor((ox + dx * t) * 1.2) + Math.floor((oz + dz * t) * 1.2)) & 1
          r = dark ? 0.36 : 0.62; g = dark ? 0.4 : 0.66; bl = dark ? 0.47 : 0.72
        }
      }
      if (dz < 0) {
        const tw = (-3 - oz) / dz
        if (tw < t) {
          t = tw; nx = 0; ny = 0; nz = 1; floor = false
          const y = oy + dy * t
          const k = (Math.sin((ox + dx * t) * 3) > 0 ? 1 : 0.8) * (y > 1.7 && y < 1.9 ? 1.5 : 1)
          r = 0.3 * k; g = 0.34 * k; bl = 0.42 * k
        }
      }
      if (t > 1e8) { out[0] = 10; out[1] = 13; out[2] = 18; out[3] = 20; return }
      let light = 0.38 + 0.62 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2])
      if (floor) {
        const px = ox + dx * t, pz = oz + dz * t
        for (const s of balls) if (ball(px, 0.001, pz, L[0], L[1], L[2], s) > 0) light *= 0.55
      }
      out[0] = 255 * r * light; out[1] = 255 * g * light; out[2] = 255 * bl * light; out[3] = t
    }
    const to: V3 = [0, 0.6, -0.5]
    const src = lookAt([0, 1.1, 4], to, TX, TY)
    const n = SW * SH
    const org = src.at
    const dir = new Float32Array(3 * n), dist = new Float32Array(n), err = new Float32Array(n), col = new Uint8Array(3 * n)
    for (let j = 0; j < SH; j++) for (let i = 0; i < SW; i++) {
      const k = j * SW + i, u = (i + 0.5) / SW, v = (j + 0.5) / SH
      const x = (2 * u - 1) * TX, y = (1 - 2 * v) * TY
      const d = unit(add(add(src.f, src.r, x), src.u, y))
      trace(org[0], org[1], org[2], d[0], d[1], d[2])
      dir.set(d, 3 * k)
      dist[k] = out[3]
      col[3 * k] = out[0]; col[3 * k + 1] = out[1]; col[3 * k + 2] = out[2]
      err[k] = 0.6 * Math.sin(u * 9 + 1) * Math.sin(v * 7 + 2) + 0.4 * Math.sin(u * 23 + v * 17) + 1.4 * (Math.random() - 0.5)
    }
    const ia = ca.createImageData(W, H), ib = cb.createImageData(W, H), ic = cc.createImageData(CW, CH)
    const depth = new Float32Array(CW * CH)
    const hub: V3 = [0, 0.45, -0.9]
    let yaw = 0.72, pitch = 0.39, held = false, touched = false, lastX = 0, lastY = 0
    const down = (e: PointerEvent) => { held = touched = true; lastX = e.clientX; lastY = e.clientY; c.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!held) return
      yaw -= (e.clientX - lastX) * 0.008
      pitch = Math.min(1.25, Math.max(0.04, pitch + (e.clientY - lastY) * 0.006))
      lastX = e.clientX; lastY = e.clientY
    }
    const up = () => { held = false }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    const picks = [0.31 * SH * SW + 0.3 * SW, 0.62 * SH * SW + 0.72 * SW, 0.86 * SH * SW + 0.42 * SW, 0.2 * SH * SW + 0.62 * SW, 0.55 * SH * SW + 0.12 * SW].map(k => Math.floor(k / SW) * SW + Math.round(k % SW))
    const hints = Array.from({ length: 420 }, () => Math.floor(Math.random() * n))
    const spot = [0, 0]
    // Where source point k lands in a view when its depth is off by `amp`. False if behind the camera.
    const land = (v: View, k: number, amp: number, w = W, h = H) => {
      const t = dist[k] * (1 + err[k] * amp * 0.17)
      const x = org[0] + dir[3 * k] * t - v.at[0], y = org[1] + dir[3 * k + 1] * t - v.at[1], z = org[2] + dir[3 * k + 2] * t - v.at[2]
      const far = x * v.f[0] + y * v.f[1] + z * v.f[2]
      if (far < 0.2) return 0
      spot[0] = ((x * v.r[0] + y * v.r[1] + z * v.r[2]) / far / v.tx * 0.5 + 0.5) * w
      spot[1] = (0.5 - (x * v.u[0] + y * v.u[1] + z * v.u[2]) / far / v.ty * 0.5) * h
      return far
    }
    const splat = (v: View, img: ImageData, amp: number, clear = false) => {
      const A = img.data, W = img.width, H = img.height
      if (clear) A.fill(0)
      else for (let i = 0; i < W * H; i++) { A[4 * i] = 10; A[4 * i + 1] = 13; A[4 * i + 2] = 18; A[4 * i + 3] = 255 }
      depth.fill(1e9)
      for (let k = 0; k < n; k++) {
        const far = land(v, k, amp, W, H)
        if (!far) continue
        const cx = Math.round(spot[0]), cy = Math.round(spot[1])
        for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) {
          const px = cx + dx, py = cy + dy
          if (px < 0 || py < 0 || px >= W || py >= H) continue
          const q = py * W + px
          if (far >= depth[q]) continue
          depth[q] = far
          A[4 * q] = col[3 * k]; A[4 * q + 1] = col[3 * k + 1]; A[4 * q + 2] = col[3 * k + 2]; A[4 * q + 3] = 255
        }
      }
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let visible = true
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    seen.observe(a)
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (!visible) return
      const time = still ? 2600 : now
      const amp = 0.5 - 0.5 * Math.cos(time * 0.0007)
      if (meter.current) meter.current.style.width = `${Math.round(amp * 100)}%`
      const v = lookAt([0.8 * Math.sin(time * 0.0005), 1.1 + 0.08 * Math.sin(time * 0.0008), 4], to, TX, TY)
      splat(v, ia, amp)
      const turn = touched || still ? yaw : yaw + 0.35 * Math.sin(time * 0.0004)
      const side = lookAt(add(hub, [Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch)], 9.4), hub, 0.5, 0.5 * CH / CW)
      splat(side, ic, amp, true)
      const B = ib.data
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const x = (2 * (i + 0.5) / W - 1) * TX, y = (1 - 2 * (j + 0.5) / H) * TY
        const dx = v.f[0] + v.r[0] * x + v.u[0] * y, dy = v.f[1] + v.r[1] * x + v.u[1] * y, dz = v.f[2] + v.r[2] * x + v.u[2] * y
        const l = Math.hypot(dx, dy, dz)
        trace(v.at[0], v.at[1], v.at[2], dx / l, dy / l, dz / l)
        const q = 4 * (j * W + i)
        B[q] = out[0]; B[q + 1] = out[1]; B[q + 2] = out[2]; B[q + 3] = 255
      }
      ca.putImageData(ia, 0, 0)
      cb.putImageData(ib, 0, 0)
      cc.putImageData(ic, 0, 0)
      // The same noisy points over the clean picture: they drift, the picture does not.
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const ow = Math.round(o.clientWidth * ratio), oh = Math.round(o.clientHeight * ratio)
      if (o.width !== ow || o.height !== oh) { o.width = ow; o.height = oh }
      const sx = ow / W, sy = oh / H
      co.clearRect(0, 0, ow, oh)
      co.fillStyle = 'rgba(255,138,76,0.6)'
      for (const k of hints) {
        if (!land(v, k, amp)) continue
        co.fillRect(spot[0] * sx - ratio, spot[1] * sy - ratio, 2 * ratio, 2 * ratio)
      }
      co.lineWidth = 1.5 * ratio
      for (const k of picks) {
        if (!land(v, k, amp)) continue
        const hx = spot[0] * sx, hy = spot[1] * sy
        if (!land(v, k, 0)) continue
        const gx = spot[0] * sx, gy = spot[1] * sy
        co.strokeStyle = 'rgba(255,138,76,0.9)'
        co.beginPath(); co.moveTo(hx, hy); co.lineTo(gx, gy); co.stroke()
        co.fillStyle = '#ff8a4c'
        co.beginPath(); co.arc(hx, hy, 4 * ratio, 0, 7); co.fill()
        co.strokeStyle = '#fff'
        co.beginPath(); co.arc(gx, gy, 6 * ratio, 0, 7); co.stroke()
        co.fillStyle = 'rgba(255,138,76,0.6)'
      }
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame); seen.disconnect()
      c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up)
    }
  }, [])
  const shot = 'aspect-[3/2] w-full rounded-[14px] border border-white/10 bg-[#0a0d12]'
  return (
    <div className="flex flex-col gap-5">
      <figure className="mx-auto flex w-full max-w-[780px] flex-col items-center">
        <div className={`${LABEL} !text-[15px] !normal-case !tracking-[0.04em] !text-[#d3d9e3]`}>Noisy Depth</div>
        <canvas ref={middle} aria-label="Noisy point cloud, drag to rotate" className="-mb-4 aspect-[3/2] w-full cursor-grab touch-pan-y active:cursor-grabbing" />
      </figure>
      <div className="grid grid-cols-1 gap-5 min-[760px]:grid-cols-2">
        <figure className="flex flex-col gap-2.5">
          <div className={`${LABEL} !text-[15px] !normal-case !tracking-[0.04em] !text-[#ff8a4c]`}>Rasterization</div>
          <canvas ref={left} aria-hidden className={shot} />
          <figcaption className="text-[15px] font-semibold text-[#ff8f82]">Errors become pixels</figcaption>
        </figure>
        <figure className="flex flex-col gap-2.5">
          <div className={`${LABEL} !text-[15px] !normal-case !tracking-[0.04em] !text-[#7fe3a8]`}>Point-Anchored Geometric Embeddings</div>
          <div className="relative">
            <canvas ref={right} aria-hidden className={shot} />
            <canvas ref={over} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full rounded-[14px]" />
          </div>
          <figcaption className="text-[15px] font-semibold text-[#7fe3a8]">Errors stay soft cues</figcaption>
        </figure>
      </div>
      <div className="flex items-center gap-4">
        <div className={`${LABEL} flex-none`}>Depth noise</div>
        <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
          <div ref={meter} className="h-full w-0 rounded-full bg-[#ff8a4c]" />
        </div>
        <div className={`${LABEL} hidden flex-none min-[560px]:block`}>Illustrative</div>
      </div>
    </div>
  )
}

// The whale, two cameras, and the photo each camera takes. Point at a spot in one photo and the same
// 3D point lights up in the other, with a line from it to each camera.
type View = { at: V3; f: V3; r: V3; u: V3; tx: number; ty: number }
const lookAt = (at: V3, to: V3, tx: number, ty: number): View => {
  const f = unit(sub3(to, at)), r = unit(cross(f, [0, 1, 0]))
  return { at, f, r, u: cross(r, f), tx, ty }
}
// A point in a view: x and y in -1..1 (y up), and its depth.
const see = (v: View, p: V3): V3 => {
  const d = sub3(p, v.at), z = dot3(d, v.f)
  return [dot3(d, v.r) / z / v.tx, dot3(d, v.u) / z / v.ty, z]
}

const TINTS = ['#8fe4ff', '#ffb37a']

function WhaleFigure() {
  const refs = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)]
  const [hidden, setHidden] = useState(-1)
  useEffect(() => {
    const canvases = refs.map((r) => r.current)
    if (canvases.some((c) => !c)) return
    const [main, ...photos] = canvases as HTMLCanvasElement[]
    const c = (cloud ??= buildCloud())
    const at = (i: number): V3 => [c.pos[3 * i], c.pos[3 * i + 1], c.pos[3 * i + 2]]
    const cams = [lookAt([-2.3, 0.5, 3.3], [-0.1, 0, 0], 0.5, 0.375), lookAt([2.6, 1.1, 2.5], [-0.1, 0, 0], 0.5, 0.375)]
    // what each camera sees: where every point lands, which points are in front, and far-to-near order
    const GX = 110, GY = 82
    const seen = cams.map((cam) => {
      const xy = new Float32Array(2 * c.n), depth = new Float32Array(c.n), front = new Uint8Array(c.n)
      const near = new Float32Array(GX * GY).fill(1e9)
      const cell = (x: number, y: number) => Math.min(GX - 1, Math.max(0, Math.floor(((x + 1) / 2) * GX))) + GX * Math.min(GY - 1, Math.max(0, Math.floor(((y + 1) / 2) * GY)))
      for (let i = 0; i < c.n; i++) {
        const [x, y, z] = see(cam, at(i))
        xy[2 * i] = x; xy[2 * i + 1] = y; depth[i] = z
        const k = cell(x, y)
        if (z < near[k]) near[k] = z
      }
      for (let i = 0; i < c.n; i++) front[i] = depth[i] < near[cell(xy[2 * i], xy[2 * i + 1])] + 0.14 ? 1 : 0
      const order = Array.from({ length: c.n }, (_, i) => i).sort((a, b) => depth[b] - depth[a])
      return { xy, depth, front, order }
    })
    const colour = (i: number, light = 1) => {
      const g = Math.min(255, 255 * c.shade[i] * light)
      return `rgb(${Math.round(g * (0.62 + 0.3 * c.pale[i]))},${Math.round(g * (0.78 + 0.18 * c.pale[i]))},${Math.round(g)})`
    }
    // start on a spot both cameras can see
    let pick = 0, best = 1e9
    for (let i = 0; i < c.n; i++) {
      if (!seen[0].front[i] || !seen[1].front[i]) continue
      const d = Math.hypot(c.pos[3 * i] - 0.55, c.pos[3 * i + 1] - 0.2, c.pos[3 * i + 2] - 0.35)
      if (d < best) { best = d; pick = i }
    }
    let dirty = true
    const fit = (canvas: HTMLCanvasElement) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio)
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; dirty = true }
      return [w, h, ratio] as const
    }
    const glow = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, tint: string) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, tint); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.globalCompositeOperation = 'lighter'
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(x, y, radius, 0, 6.2832); ctx.fill()
      ctx.globalCompositeOperation = 'source-over'
    }
    const drawPhoto = (k: number) => {
      const canvas = photos[k], ctx = canvas.getContext('2d')!
      const [w, h, ratio] = fit(canvas)
      const sky = ctx.createLinearGradient(0, 0, 0, h)
      sky.addColorStop(0, '#16202e'); sky.addColorStop(1, '#090d14')
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h)
      const s = seen[k], dot = Math.max(1.5, w / 190)
      for (const i of s.order) {
        ctx.fillStyle = colour(i)
        ctx.fillRect(((s.xy[2 * i] + 1) / 2) * w - dot / 2, ((1 - s.xy[2 * i + 1]) / 2) * h - dot / 2, dot, dot)
      }
      const x = ((s.xy[2 * pick] + 1) / 2) * w, y = ((1 - s.xy[2 * pick + 1]) / 2) * h, half = w / 22
      ctx.lineWidth = 1.6 * ratio
      if (s.front[pick]) {
        glow(ctx, x, y, w / 7, TINTS[k])
        ctx.strokeStyle = '#ffffff'
        ctx.strokeRect(x - half, y - half, 2 * half, 2 * half)
      } else {
        ctx.setLineDash([5 * ratio, 4 * ratio]); ctx.strokeStyle = TINTS[k]
        ctx.strokeRect(x - half, y - half, 2 * half, 2 * half); ctx.setLineDash([])
      }
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const drawMain = (time: number) => {
      const ctx = main.getContext('2d')!
      const [w, h, ratio] = fit(main)
      const swing = still ? 0.1 : 0.1 + 0.22 * Math.sin(time * 0.0003)
      const target: V3 = [0.1, 0.1, 1.3]
      const eye: V3 = [target[0] + 9.5 * Math.sin(swing) * 0.93, target[1] + 3.3, target[2] + 9.5 * Math.cos(swing) * 0.93]
      const view = lookAt(eye, target, 0.36, (0.36 * h) / w)
      const px = (p: V3): [number, number] => { const [x, y] = see(view, p); return [((x + 1) / 2) * w, ((1 - y) / 2) * h] }
      const path = (list: V3[], close = false) => { ctx.beginPath(); list.forEach((p, k) => { const [x, y] = px(p); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }); if (close) ctx.closePath() }
      ctx.clearRect(0, 0, w, h)
      // a floor far below, and the whale's shadow on it
      ctx.lineWidth = ratio
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'
      for (let k = -5; k <= 5; k++) { path([[k, -1.5, -3], [k, -1.5, 5]]); ctx.stroke(); if (k >= -3) { path([[-5, -1.5, k], [5, -1.5, k]]); ctx.stroke() } }
      ctx.fillStyle = 'rgba(0,0,0,0.55)'
      const ring: V3[] = []
      for (let a = 0; a < 6.2832; a += 0.3) ring.push([-0.2 + 1.7 * Math.cos(a), -1.5, 0.6 * Math.sin(a)])
      path(ring, true); ctx.fill()
      const bob = still ? 0 : 0.05 * Math.sin(time * 0.0009)
      const dot = Math.max(1.2, w / 520)
      for (let i = 0; i < c.n; i++) {
        const [x, y] = px([c.pos[3 * i], c.pos[3 * i + 1] + bob, c.pos[3 * i + 2]])
        ctx.fillStyle = colour(i, 0.9)
        ctx.fillRect(x, y, dot, dot)
      }
      const p = add(at(pick), [0, bob, 0])
      cams.forEach((cam, k) => {
        const mid = add(cam.at, cam.f, 0.7)
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(mid, cam.r, a * 0.7 * cam.tx), cam.u, b * 0.7 * cam.ty))
        // the line from the point to this camera
        ctx.strokeStyle = TINTS[k]; ctx.lineWidth = 1.8 * ratio
        path([p, cam.at]); ctx.stroke()
        ctx.strokeStyle = '#e6eaf0'; ctx.lineWidth = 1.2 * ratio
        for (const corner of corners) { path([cam.at, corner]); ctx.stroke() }
        path(corners, true); ctx.fillStyle = 'rgba(230,234,240,0.1)'; ctx.fill(); ctx.stroke()
        // where that line crosses the image plane
        const d = unit(sub3(p, cam.at)), on = add(cam.at, d, 0.7 / dot3(d, cam.f))
        path([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(on, cam.r, a * 0.06), cam.u, b * 0.06)), true)
        ctx.fillStyle = TINTS[k]; ctx.fill()
        const [lx, ly] = px(add(cam.at, [0, -0.28, 0]))
        ctx.font = `${12 * ratio}px 'Azeret Mono', monospace`; ctx.textAlign = 'center'; ctx.fillStyle = TINTS[k]
        ctx.fillText(k ? 'VIEW J' : 'VIEW I', lx, ly + 10 * ratio)
      })
      const [x, y] = px(p)
      glow(ctx, x, y, w / 26, '#ffffff')
    }
    let frame = 0, visible = true
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    watch.observe(main)
    const loop = (time: number) => {
      frame = requestAnimationFrame(loop)
      if (!visible) return
      photos.forEach(fit)
      if (dirty) { dirty = false; drawPhoto(0); drawPhoto(1) }
      drawMain(time)
    }
    frame = requestAnimationFrame(loop)
    const offs = photos.map((canvas, k) => {
      const move = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect()
        const x = ((event.clientX - box.left) / box.width) * 2 - 1, y = 1 - ((event.clientY - box.top) / box.height) * 2
        const s = seen[k]
        let hit = -1, gap = 0.09
        for (let i = 0; i < c.n; i++) {
          if (!s.front[i]) continue
          const d = Math.hypot(s.xy[2 * i] - x, (s.xy[2 * i + 1] - y) * 0.75)
          if (d < gap) { gap = d; hit = i }
        }
        if (hit < 0 || hit === pick) return
        pick = hit; dirty = true
        setHidden(seen[1 - k].front[hit] ? -1 : 1 - k)
      }
      canvas.addEventListener('pointermove', move)
      canvas.addEventListener('pointerdown', move)
      return () => { canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerdown', move) }
    })
    return () => { cancelAnimationFrame(frame); watch.disconnect(); offs.forEach((off) => off()) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="flex flex-col gap-4">
      <canvas ref={refs[0]} aria-label="A whale floating between two cameras, with a line from one point on it to each camera" className="aspect-[16/9] w-full" />
      <div className="grid grid-cols-2 gap-4">
        {['View i', 'View j'].map((name, k) => (
          <figure key={name} className="flex flex-col gap-2">
            <canvas ref={refs[k + 1]} aria-label={`The photo taken by ${name}`} className="aspect-[4/3] w-full cursor-crosshair touch-none rounded-[12px] border" style={{ borderColor: TINTS[k] + '88' }} />
            <figcaption className={`${LABEL} flex justify-between gap-2`}>
              <span style={{ color: TINTS[k] }}>{name}</span>
              {hidden === k && <span>hidden from this view</span>}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className={`${LABEL} text-center`}>Move over a photo</p>
    </div>
  )
}

type Table = { name: string; groups: string[]; rows: [string, ...string[]][] }

const metrics = ['PSNR ↑', 'SSIM ↑', 'LPIPS ↓']

const tables: Table[] = [
  {
    name: 'RealEstate10K',
    groups: ['Small overlap', 'Medium overlap', 'Large overlap'],
    rows: [
      ['Depth Anything 3', '14.83', '0.463', '0.474', '16.16', '0.501', '0.405', '17.43', '0.525', '0.346'],
      ['WorldMirror', '18.34', '0.652', '0.297', '20.42', '0.709', '0.241', '22.53', '0.754', '0.196'],
      ['LVSM', '23.83', '0.800', '0.175', '26.69', '0.855', '0.129', '29.34', '0.898', '0.092'],
      ['PVSM', '23.77', '0.802', '0.175', '26.26', '0.856', '0.129', '28.34', '0.892', '0.095'],
      ['LagerNVS', '23.95', '0.785', '0.161', '26.32', '0.830', '0.121', '29.21', '0.879', '0.084'],
      ['RaViS (Ours)', '25.40', '0.839', '0.153', '28.09', '0.883', '0.114', '30.79', '0.922', '0.079'],
    ],
  },
  {
    name: 'DL3DV',
    groups: ['2 context views', '4 context views', '16 context views'],
    rows: [
      ['LVSM', '14.58', '0.382', '0.599', '16.73', '0.457', '0.489', '20.92', '0.625', '0.301'],
      ['PVSM', '15.97', '0.427', '0.552', '16.74', '0.439', '0.517', '16.54', '0.423', '0.543'],
      ['LagerNVS', '15.95', '0.427', '0.538', '17.52', '0.476', '0.451', '20.13', '0.574', '0.324'],
      ['RaViS (Ours)', '16.97', '0.483', '0.465', '19.15', '0.567', '0.350', '22.68', '0.702', '0.214'],
    ],
  },
  {
    name: 'Zero-shot',
    groups: ['MipNeRF360', 'Free', 'Hike'],
    rows: [
      ['LVSM', '19.18', '0.434', '0.448', '19.40', '0.533', '0.373', '18.24', '0.347', '0.453'],
      ['PVSM', '19.19', '0.434', '0.445', '18.64', '0.502', '0.392', '17.18', '0.277', '0.539'],
      ['LagerNVS', '19.48', '0.426', '0.423', '19.17', '0.507', '0.366', '18.01', '0.310', '0.450'],
      ['RaViS (Ours)', '20.87', '0.522', '0.327', '21.05', '0.616', '0.283', '19.20', '0.423', '0.384'],
    ],
  },
]

function Numbers() {
  const [shown, setShown] = useState(0)
  const table = tables[shown]
  return (
    <Pane optics={PLAIN} radius={28} className="flex flex-col gap-4 p-[22px]">
      <div className="flex flex-wrap gap-2">
        {tables.map((t, i) =>
          i === shown ? (
            <GlassButton key={t.name} size="sm" material="tinted" pull={false} className="bg-orange-600 !font-extrabold text-white" onClick={() => setShown(i)}>
              {t.name}
            </GlassButton>
          ) : (
            <GlassButton key={t.name} size="sm" onClick={() => setShown(i)}>
              {t.name}
            </GlassButton>
          ),
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-right text-[13.5px] tabular-nums">
          <thead>
            <tr className="text-[#d3d9e3]">
              <th rowSpan={2} className="pb-1 text-left align-bottom font-semibold">Method</th>
              {table.groups.map((group) => (
                <th key={group} colSpan={3} className="border-b border-white/15 px-2 pb-1 text-center font-semibold">{group}</th>
              ))}
            </tr>
            <tr className="text-[12px] text-[#8b97a8]">
              {table.groups.flatMap((group) => metrics.map((m) => <th key={group + m} className="px-2 py-1 font-medium">{m}</th>))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([method, ...cells]) => {
              const ours = method.startsWith('RaViS')
              return (
                <tr key={method} className={ours ? 'bg-white/[0.08] font-bold text-white' : 'border-t border-white/[0.06] text-[#c3cbd7]'}>
                  <td className={`py-1.5 pr-2 text-left ${ours ? 'rounded-l-lg pl-2' : ''}`}>{method}</td>
                  {cells.map((cell, i) => (
                    <td key={i} className={`px-2 py-1.5 ${ours && i === cells.length - 1 ? 'rounded-r-lg' : ''}`}>{cell}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Pane>
  )
}

const bibtex = `@article{kim2026ravis,
  title   = {Raster-Free View Synthesis with Point-Anchored Geometric Embeddings},
  author  = {Kim, Daeyeon and Kim, Jinhyeok and Cho, Sunghyun},
  note    = {Under review},
  year    = {2026}
}`


// Behind the title: a room as a dim point cloud with a few cameras around it. Now and then two points
// far apart are joined by a thread of light, the way attention relates patches through their 3D positions.
function HeroScene() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let seed = 1207
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
    const pos: number[] = [], tone: number[] = []
    // a face of points: corner, two edges, how many, how bright
    const sheet = (o: V3, a: V3, b: V3, count: number, light: number) => {
      for (let k = 0; k < count; k++) {
        const u = rnd(), v = rnd()
        pos.push(o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v, o[2] + a[2] * u + b[2] * v)
        tone.push(light * (0.75 + 0.25 * rnd()))
      }
    }
    const box = (c: V3, size: V3, density: number) => {
      const [x, y, z] = [c[0] - size[0] / 2, c[1] - size[1] / 2, c[2] - size[2] / 2]
      const [w, h, d] = size
      sheet([x, y + h, z], [w, 0, 0], [0, 0, d], Math.round(w * d * density), 1) // top
      sheet([x, y, z + d], [w, 0, 0], [0, h, 0], Math.round(w * h * density), 0.7) // front
      sheet([x, y, z], [0, 0, d], [0, h, 0], Math.round(d * h * density), 0.5) // left
      sheet([x + w, y, z], [0, 0, d], [0, h, 0], Math.round(d * h * density), 0.5) // right
    }
    sheet([-3.4, 0, -1.7], [6.8, 0, 0], [0, 0, 3.6], 2600, 0.5) // floor
    sheet([-3.4, 0, -1.7], [6.8, 0, 0], [0, 1.9, 0], 1700, 0.42) // back wall
    sheet([-3.4, 0, -1.7], [0, 0, 3.6], [0, 1.9, 0], 900, 0.34) // left wall
    const walls = tone.length
    box([-1.5, 0.28, -0.6], [2.0, 0.56, 0.85], 520) // sofa seat
    box([-1.5, 0.75, -1.0], [2.0, 0.6, 0.22], 520) // sofa back
    box([0.5, 0.2, 0.35], [1.1, 0.4, 0.7], 520) // table
    box([2.3, 0.8, -1.25], [0.9, 1.6, 0.5], 420) // shelf
    box([1.25, 0.55, -1.2], [0.16, 1.1, 0.16], 700) // lamp post
    box([1.25, 1.22, -1.2], [0.5, 0.3, 0.5], 700) // lamp shade
    box([-2.9, 0.35, 0.9], [0.6, 0.7, 0.6], 480) // side chair
    const n = tone.length
    const at = (i: number): V3 => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]
    const cams = ([[-3.6, 1.0, 2.2], [-2.4, 1.9, 3.0], [2.5, 1.9, 3.0], [3.7, 1.0, 2.1]] as V3[]).map((p) => lookAt(p, [0, 0.5, -0.3], 0.5, 0.375))
    // threads of light between two points on the furniture or the walls
    type Thread = { a: number; b: number; born: number; life: number }
    const pickPair = (now: number): Thread => {
      for (;;) {
        const a = walls + Math.floor(rnd() * (n - walls)), b = Math.floor(rnd() * n)
        const d = Math.hypot(pos[3 * a] - pos[3 * b], pos[3 * a + 1] - pos[3 * b + 1], pos[3 * a + 2] - pos[3 * b + 2])
        if (d > 1.4 && d < 4.2) return { a, b, born: now, life: 2600 + rnd() * 1800 }
      }
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const threads: Thread[] = Array.from({ length: 6 }, (_, k) => ({ ...pickPair(0), born: still ? -900 : -k * 800 }))
    let frame = 0, visible = true
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    watch.observe(canvas)
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw)
      if (!visible) return
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio)
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      // The scene stays put while the page scrolls past it: it starts behind the wordmark, sinks to the
      // middle of the window over the first screen, dims, and turns a little with the scroll.
      const scrolled = window.scrollY, past = clamp(scrolled / window.innerHeight)
      const shift = h * (-0.15 + 0.15 * past)
      canvas.style.opacity = String(1 - 0.5 * past)
      const swing = (still ? 0.15 : 0.32 * Math.sin(time * 0.00022)) + scrolled * 0.00012
      const target: V3 = [0, 0.6, 0.2]
      const view = lookAt([target[0] + 8.2 * Math.sin(swing), 2.5, target[2] + 8.2 * Math.cos(swing)], target, 0.46, (0.46 * h) / w)
      const px = (p: V3): [number, number] => { const [x, y] = see(view, p); return [((x + 1) / 2) * w, ((1 - y) / 2) * h + shift] }
      ctx.clearRect(0, 0, w, h)
      const dot = Math.max(1, ratio * 1.2)
      for (let i = 0; i < n; i++) {
        const [x, y] = px(at(i))
        const g = Math.round(225 * tone[i])
        ctx.fillStyle = `rgb(${Math.round(g * 0.86)},${Math.round(g * 0.93)},${g + 20})`
        ctx.fillRect(x, y, dot, dot)
      }
      ctx.lineWidth = ratio
      ctx.strokeStyle = 'rgba(230,234,240,0.42)'
      for (const cam of cams) {
        const mid = add(cam.at, cam.f, 0.5)
        const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(mid, cam.r, a * 0.5 * cam.tx), cam.u, b * 0.5 * cam.ty))
        ctx.beginPath()
        for (const corner of corners) { ctx.moveTo(...px(cam.at)); ctx.lineTo(...px(corner)) }
        corners.forEach((corner, k) => { const [x, y] = px(corner); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y) })
        ctx.closePath(); ctx.stroke()
      }
      ctx.globalCompositeOperation = 'lighter'
      threads.forEach((t, k) => {
        let age = (time - t.born) / t.life
        if (still) age = 0.5
        else if (age >= 1) { threads[k] = pickPair(time); return }
        if (age < 0) return
        const strength = Math.sin(Math.PI * age) ** 1.5
        const pa = at(t.a), pb = at(t.b)
        const [ax, ay] = px(pa), [bx, by] = px(pb)
        const [mx, my] = px([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 0.9, (pa[2] + pb[2]) / 2])
        ctx.strokeStyle = `rgba(255,138,76,${0.85 * strength})`
        ctx.lineWidth = 2 * ratio
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(mx, my, bx, by); ctx.stroke()
        for (const [x, y] of [[ax, ay], [bx, by]]) {
          const glow = ctx.createRadialGradient(x, y, 0, x, y, 22 * ratio)
          glow.addColorStop(0, `rgba(255,210,170,${strength})`); glow.addColorStop(0.3, `rgba(255,138,76,${0.6 * strength})`); glow.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = glow
          ctx.beginPath(); ctx.arc(x, y, 22 * ratio, 0, 6.2832); ctx.fill()
        }
      })
      // fade out towards the left and right edges
      ctx.globalCompositeOperation = 'destination-out'
      for (const [x0, x1] of [[0, w * 0.1], [w, w * 0.9]]) {
        const g = ctx.createLinearGradient(x0, 0, x1, 0)
        g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    frame = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(frame); watch.disconnect() }
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-[5] h-screen w-screen" />
}

function Hero() {
  return (
    <header className="relative mx-auto flex max-w-[1240px] flex-col items-center gap-5 px-6 pt-8 pb-8 text-center">
      <HeroScene />
      <div className="relative font-serif text-[clamp(120px,29vw,400px)] leading-[0.92] font-medium tracking-[-0.04em] whitespace-nowrap select-none">RaViS</div>
      <div className="relative -mx-6 flex flex-col items-center gap-5 self-stretch px-6 pt-6 pb-16">
      <div className="relative flex flex-col items-center gap-5">
      <p className="font-serif text-[clamp(26px,4.3vw,58px)] leading-[1.05] font-medium tracking-[-0.015em] min-[900px]:whitespace-nowrap">
        <Em>Attend to the geometry</Em>, do not rasterize it.
      </p>
      <div aria-hidden className="my-2 h-px w-24 bg-white/30" />
      <h1 className="font-serif text-[clamp(17px,2.3vw,31px)] leading-[1.15] font-medium tracking-[-0.01em] text-[#d3d9e3] min-[700px]:whitespace-nowrap">
        Raster-Free View Synthesis with Point-Anchored Geometric Embeddings
      </h1>
      <p className="text-[17px] text-[#d3d9e3]">
        Daeyeon Kim*, Jinhyeok Kim*, Sunghyun Cho
        <span className={`${LABEL} mt-1.5 block`}>* Equal contribution</span>
        <span className="mt-3 block text-[19px] font-medium text-white">POSTECH</span>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        <GlassButton disabled icon={icons.Paper} iconPosition="start">Paper (soon)</GlassButton>
        <GlassButton disabled icon={icons.Code} iconPosition="start">Code (soon)</GlassButton>
      </div>
      </div>
      </div>
    </header>
  )
}

// PSNR under per-pixel depth noise of growing strength (600 RealEstate10K scenes, poses and latents fixed).
const levels: { sigma: number; pvsm: number; ours: number }[] = [
  { sigma: 0, pvsm: 26.27, ours: 28.28 },
  { sigma: 0.1, pvsm: 25.37, ours: 27.38 },
  { sigma: 0.2, pvsm: 24.36, ours: 26.87 },
  { sigma: 0.4, pvsm: 22.5, ours: 25.88 },
]

// Pinned: scrolling turns the depth noise up. The cloud is a drawing of that noise, the numbers are measured.
function Study() {
  const [ref, p] = useProgress(true)
  const at = Math.min(levels.length - 1, Math.floor(p * levels.length))
  const level = levels[at]
  const noise = useRef(0)
  noise.current = 0.012 + level.sigma * 0.5
  const readout: [string, string, boolean][] = [
    ['Depth noise', level.sigma.toFixed(1), false],
    ['PVSM, rasterized', level.pvsm.toFixed(2) + ' dB', false],
    ['RaViS, attended', level.ours.toFixed(2) + ' dB', true],
    ['Gap', '+' + (level.ours - level.pvsm).toFixed(2) + ' dB', true],
  ]
  return (
    <div ref={ref} className="relative h-[340vh]">
      <div className="sticky top-0 mx-auto flex h-screen max-w-[1240px] flex-col justify-center gap-6 px-6 py-10">
        <div id="study" className="flex items-center gap-4">
          <span className={`${LABEL} flex-none whitespace-nowrap`}>04 — Study</span>
          <Rule />
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-1 items-center gap-6 min-[900px]:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div className="flex flex-col gap-4">
            <h2 className="font-serif text-[clamp(28px,3.4vw,42px)] leading-[1.06] font-medium tracking-[-0.015em]">
              Keep scrolling. The geometry gets <Em>worse</Em>.
            </h2>
            <p className={`max-w-[360px] font-mono text-[12.5px] leading-[1.75] ${MUTED}`}>
              Noise is added to the GFM depth only. PVSM rasterizes it, RaViS attends to it.
            </p>
            <div className="flex gap-1.5">
              {levels.map((l, i) => (
                <span key={l.sigma} className={`h-[3px] flex-1 ${i <= at ? 'bg-[#ff8a4c]' : 'bg-white/15'}`} />
              ))}
            </div>
          </div>
          <PointCloud noise={() => noise.current} className="h-[min(52vh,520px)] w-full" />
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-4 min-[900px]:grid-cols-4">
          {readout.map(([label, value, strong]) => (
            <div key={label} className="flex flex-col gap-1">
              <span className={LABEL}>{label}</span>
              <span className={`font-mono text-[clamp(20px,2.4vw,30px)] font-semibold tabular-nums ${strong ? 'text-white' : 'text-[#a9b4c4]'}`}>{value}</span>
            </div>
          ))}
        </div>
        <p className={`${LABEL} !normal-case !tracking-normal`}>Point cloud illustrative. PSNR measured at each level.</p>
      </div>
    </div>
  )
}

const nav: [string, string][] = [['Idea', '#idea'], ['Method', '#method'], ['PAGE', '#page'], ['Study', '#study'], ['Videos', '#videos'], ['Numbers', '#numbers']]

const cmpLabels = ['LVSM', 'LagerNVS', 'PVSM', 'RaViS (Ours)']

export default function Ravis() {
  const body = 'mx-auto flex max-w-[1240px] flex-col gap-9 px-6 py-[clamp(56px,9vw,120px)]'
  const prose = `font-mono text-[12.5px] leading-[1.8] ${MUTED}`
  return (
    <div className="relative isolate text-[15px] leading-[1.6]">
      <Light />
      <nav className="sticky top-0 z-50 border-b border-white/15 bg-black/70 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-[1240px] items-center justify-between gap-6 px-6">
          <a href="#top" className="font-serif text-[20px] font-medium tracking-[-0.01em]">RaViS.</a>
          <div className="hidden gap-6 min-[700px]:flex">
            {nav.map(([name, href]) => (
              <a key={href} href={href} className={`${LABEL} transition-colors hover:text-white`}>{name}</a>
            ))}
          </div>
        </div>
      </nav>
      <div id="top" />
      <Hero />

      <section className={body}>
        <Head id="idea" n="01" label="Idea">
          Rasterizing estimated geometry copies its errors into the image. <span className="whitespace-nowrap">A <Em>hint</Em></span> for attention does not.
        </Head>
        <Reveal>
          <Pane optics={PLAIN} radius={28} className="p-[22px]">
            <IdeaFigure />
          </Pane>
        </Reveal>
      </section>

      <section className={body}>
        <Head id="method" n="02" label="Method">
          One frozen foundation model, one transformer, and <Em>no rasterizer</Em> in between.
        </Head>
        <div className="grid grid-cols-1 gap-9 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Reveal className="flex flex-col gap-6">
            <Facts
              rows={[
                ['Geometry', 'Frozen VGGT-Ω', '1B'],
                ['Trainable', 'Transformer + DPT decoder', '205M'],
                ['Transformer', 'Decoder-only, 768 wide', '24 layers'],
                ['Tokens', 'Per view', '32 × 32'],
                ['Loss', 'RGB + perceptual', 'λ = 0.5'],
              ]}
            />
          </Reveal>
          <Reveal delay={0.07}>
            <Pane optics={PLAIN} radius={28} className="flex h-full flex-col justify-center gap-5 p-[22px]">
              <Flow label="PIPELINE">
                <Node title="Inputs" />
                <Arrow />
                <Node title="Frozen GFM" />
                <Arrow />
                <Node title="Transformer" tone="key" />
                <Arrow />
                <Node title="Target view" tone="good" />
              </Flow>
            </Pane>
          </Reveal>
        </div>
      </section>

      <section className={body}>
        <Head id="page" n="03" label="PAGE">
          Every patch is anchored at its <Em>own 3D point</Em>, not at its camera.
        </Head>
        <div className="grid grid-cols-1 items-center gap-9 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Reveal className="flex flex-col gap-4">
            <p className={prose}>
              Two patches meet in attention through the relative rotation of their cameras and the relative position of their 3D points. No parameters, invariant to the global frame.
            </p>
          </Reveal>
          <Reveal delay={0.07}>
            <Pane optics={PLAIN} radius={28} className="p-[22px]">
              <WhaleFigure />
            </Pane>
          </Reveal>
        </div>
      </section>

      <Study />

      <section className={body}>
        <Head id="videos" n="05" label="Videos">
          The same camera path, four methods. Watch the <Em>fine structure</Em>.
        </Head>
        <Reveal>
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <p className={prose}>DL3DV with 4 context views, then RealEstate10K with 2.</p>
            {['cmp_1', 'cmp_2', 'cmp_3'].map((name) => (
              <Clip key={name} file={name + '.mp4'} crop={1804 / 256} labels={cmpLabels} />
            ))}
            <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-2">
              {['cmp_4', 'cmp_5'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={1036 / 256} labels={cmpLabels} />
              ))}
            </div>
          </Pane>
        </Reveal>
        <div className="grid grid-cols-1 gap-9 min-[900px]:grid-cols-2">
          <Reveal>
            <Pane optics={PLAIN} radius={28} className="flex h-full flex-col gap-5 p-[22px]">
              <span className={LABEL}>What the geometry looks like</span>
              <p className={prose}>Red patches have no 3D point at all.</p>
              {['re10k_traj_1', 're10k_traj_3', 're10k_traj_4', 're10k_traj_6'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={3} labels={['RaViS (Ours)', 'Projected depth', 'Fallback patches']} />
              ))}
            </Pane>
          </Reveal>
          <Reveal delay={0.07}>
            <Pane optics={PLAIN} radius={28} className="flex h-full flex-col gap-5 p-[22px]">
              <span className={LABEL}>Zero-shot on unseen datasets</span>
              <p className={prose}>Trained on DL3DV only. A red border marks a change of context views.</p>
              {['zs_mipnerf360_garden', 'zs_mipnerf360_kitchen', 'zs_free_road'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={902 / 256} labels={['RaViS (Ours)', 'Ground truth']} />
              ))}
            </Pane>
          </Reveal>
        </div>
      </section>

      <section className={body}>
        <Head id="numbers" n="06" label="Numbers">
          Best on <Em>every metric</Em> of five benchmarks, with estimated cameras only.
        </Head>
        <Reveal>
          <Facts
            rows={[
              ['RealEstate10K', 'PSNR over the best baseline', 'at least +1.4 dB'],
              ['DL3DV', '2 to 16 context views', '+1.0 to +1.8 dB'],
              ['Zero-shot', 'MipNeRF360 / Free / Hike', '+1.39 / +1.65 / +0.96 dB'],
            ]}
          />
        </Reveal>
        <Reveal>
          <Numbers />
        </Reveal>
      </section>

      <footer className="mx-auto flex max-w-[1240px] flex-col gap-6 overflow-hidden px-6 pt-10">
        <div className="flex items-center gap-4">
          <span className={`${LABEL} flex-none whitespace-nowrap`}>07 — BibTeX</span>
          <Rule />
        </div>
        <pre className="overflow-x-auto font-mono text-[12.5px] leading-[1.7] text-[#c3cbd7]">{bibtex}</pre>
        <div aria-hidden className="-mb-[0.19em] text-center font-serif text-[clamp(120px,30vw,420px)] leading-[0.8] font-medium tracking-[-0.04em] text-[#2a2e36] select-none">RaViS</div>
      </footer>
    </div>
  )
}
