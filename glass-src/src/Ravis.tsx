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

// ---------------------------------------------------------------------------------------------
// The subject of the page: a small scene as a point cloud, drawn fresh on a canvas. Every point
// has its own depth error along the ray of the camera that "saw" it; `noise` scales that error.

type Cloud = { pos: Float32Array; ray: Float32Array; err: Float32Array; shade: Float32Array; n: number }

function buildCloud(): Cloud {
  let seed = 28003
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd())
  // Stacked blocks: [centre x, y, z, size x, y, z]
  const blocks = [
    [0, -0.62, 0, 1.5, 0.36, 1.1],
    [-0.28, -0.18, 0.1, 0.9, 0.52, 0.8],
    [0.42, -0.1, -0.22, 0.6, 0.68, 0.56],
    [-0.1, 0.36, 0.05, 0.66, 0.5, 0.6],
    [0.3, 0.74, -0.1, 0.42, 0.34, 0.4],
    [-0.62, -0.3, -0.42, 0.34, 0.3, 0.34],
  ]
  const pos: number[] = []
  const ray: number[] = []
  const err: number[] = []
  const shade: number[] = []
  const eye = [2.6, 1.2, 3.2]
  const sun = [0.45, 0.8, 0.4]
  for (const [cx, cy, cz, sx, sy, sz] of blocks) {
    const faces: [number[], number][] = [
      [[1, 0, 0], sy * sz], [[-1, 0, 0], sy * sz], [[0, 1, 0], sx * sz], [[0, -1, 0], sx * sz], [[0, 0, 1], sx * sy], [[0, 0, -1], sx * sy],
    ]
    for (const [nrm, area] of faces) {
      const count = Math.round(area * 1500)
      for (let k = 0; k < count; k++) {
        const u = rnd() - 0.5
        const v = rnd() - 0.5
        const p = nrm[0] !== 0 ? [cx + (nrm[0] * sx) / 2, cy + u * sy, cz + v * sz] : nrm[1] !== 0 ? [cx + u * sx, cy + (nrm[1] * sy) / 2, cz + v * sz] : [cx + u * sx, cy + v * sy, cz + (nrm[2] * sz) / 2]
        const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]]
        const len = Math.hypot(d[0], d[1], d[2])
        pos.push(p[0], p[1], p[2])
        ray.push(d[0] / len, d[1] / len, d[2] / len)
        err.push(gauss())
        shade.push(0.34 + 0.66 * Math.max(0, nrm[0] * sun[0] + nrm[1] * sun[1] + nrm[2] * sun[2]))
      }
    }
  }
  return { pos: new Float32Array(pos), ray: new Float32Array(ray), err: new Float32Array(err), shade: new Float32Array(shade), n: err.length }
}

let cloud: Cloud | undefined

function PointCloud({ noise, className = '' }: { noise: () => number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const want = useRef(noise)
  want.current = noise
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const c = (cloud ??= buildCloud())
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
      const angle = still ? 0.7 : 0.7 + time * 0.00016
      const ca = Math.cos(angle), sa = Math.sin(angle)
      const ct = Math.cos(0.36), st = Math.sin(0.36)
      const scale = Math.min(w, h) * 0.42
      const dot = Math.max(1, ratio * 1.25)
      ctx.clearRect(0, 0, w, h)
      for (let i = 0; i < c.n; i++) {
        const e = c.err[i] * amp
        const x = c.pos[3 * i] + c.ray[3 * i] * e
        const y = c.pos[3 * i + 1] + c.ray[3 * i + 1] * e
        const z = c.pos[3 * i + 2] + c.ray[3 * i + 2] * e
        const rx = x * ca + z * sa
        const rz = z * ca - x * sa
        const ty = y * ct - rz * st
        const tz = rz * ct + y * st
        const persp = 3.4 / (3.4 - tz)
        const grey = Math.round(255 * Math.min(1, c.shade[i] * (0.72 + 0.2 * tz)))
        ctx.fillStyle = `rgb(${grey},${grey},${Math.min(255, grey + 10)})`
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

// Two cameras looking into one small scene, drawn from real 3D coordinates through one projection,
// so that the rays, the patches and the anchors agree with each other.
type V3 = [number, number, number]
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const sub3 = (a: V3, b: V3): V3 => add(a, b, -1)
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }

const YAW = 0.5, TILT = 0.42
function turn([x, y, z]: V3): V3 {
  const x1 = x * Math.cos(YAW) - z * Math.sin(YAW)
  const z1 = x * Math.sin(YAW) + z * Math.cos(YAW)
  return [x1, y * Math.cos(TILT) - z1 * Math.sin(TILT), z1 * Math.cos(TILT) + y * Math.sin(TILT)]
}
function proj(p: V3): [number, number] {
  const [x, y, z] = turn(p)
  const s = (13 / (13 - z)) * 74
  return [372 + x * s, 262 - y * s]
}
const pts = (list: V3[]) => list.map((p) => proj(p).map((v) => v.toFixed(1)).join(',')).join(' ')

// The faces of a box that look towards the viewer, far ones first.
function boxFaces(c: V3, size: V3) {
  const h: V3 = [size[0] / 2, size[1] / 2, size[2] / 2]
  const faces: { n: V3; quad: V3[] }[] = []
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const n: V3 = [0, 0, 0]
      n[axis] = sign
      if (turn(n)[2] <= 0.02) continue
      const a = (axis + 1) % 3, b = (axis + 2) % 3
      const quad = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
        const p: V3 = [c[0], c[1], c[2]]
        p[axis] += sign * h[axis]
        p[a] += u * h[a]
        p[b] += v * h[b]
        return p
      })
      faces.push({ n, quad })
    }
  }
  return faces
}

function camera(at: V3, look: V3, hit: V3) {
  const f = unit(sub3(look, at))
  const r = unit(cross(f, [0, 1, 0]))
  const u = cross(r, f)
  const depth = 0.62, w = 0.4, h = 0.3
  const mid = add(at, f, depth)
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(mid, r, a * w), u, b * h))
  // where the ray to the anchor crosses the image plane: that is the patch
  const d = unit(sub3(hit, at))
  const on = add(at, d, depth / dot3(d, f))
  const patch = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(on, r, a * 0.085), u, b * 0.085))
  return { at, corners, patch, on }
}

// A small square lying on a face around its anchor.
function surfel(p: V3, a: V3, b: V3, size = 0.13): V3[] {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => add(add(p, a, u * size), b, v * size))
}

function PageFigure() {
  const CYAN = '#8fe4ff', AMBER = '#ffb37a'
  const big: [V3, V3] = [[-0.25, 0.6, -0.5], [1.9, 1.2, 1.3]]
  const small: [V3, V3] = [[1.15, 0.38, 0.35], [0.9, 0.76, 0.9]]
  const pi: V3 = [-0.55, 0.78, 0.15] // on the front face of the big box
  const pj: V3 = [1.6, 0.45, 0.3] // on the right face of the small box
  const ci = camera([-1.5, 1.3, 3.3], [-0.3, 0.6, 0], pi)
  const cj = camera([3.5, 1.0, 1.9], [1.0, 0.5, 0], pj)
  const grid: V3[][] = []
  for (let k = -4; k <= 4; k++) {
    grid.push([[k, 0, -2.5], [k, 0, 3.5]])
    if (k >= -2.5 && k <= 3.5) grid.push([[-4, 0, k], [4, 0, k]])
  }
  const shade = (n: V3) => (n[1] > 0 ? '#59616f' : n[2] > 0 ? '#3b424e' : '#2b313b')
  const frustum = (cam: ReturnType<typeof camera>, colour: string) => (
    <g stroke="#e6eaf0" strokeWidth="1.3" strokeLinejoin="round" fill="none">
      {cam.corners.map((corner, k) => <polyline key={k} points={pts([cam.at, corner])} />)}
      <polygon points={pts(cam.corners)} fill="#e6eaf0" fillOpacity="0.1" />
      <polygon points={pts(cam.patch)} fill={colour} stroke={colour} />
    </g>
  )
  const halo = { paintOrder: 'stroke', stroke: '#0c0f14', strokeWidth: 4, strokeLinejoin: 'round' } as const
  const [ix, iy] = proj(pi), [jx, jy] = proj(pj)
  const [ax, ay] = proj(ci.at), [bx, by] = proj(cj.at)
  return (
    <svg viewBox="0 0 660 430" role="img" aria-label="Two cameras look into a scene. Each image patch is anchored at its own 3D point, and two patches are related by a relative rotation and a relative position" className="w-full">
      <defs>
        <marker id="tip" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#ffffff" /></marker>
        <marker id="tip2" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#a9b4c4" /></marker>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.45" stopColor="#fff" /></linearGradient>
        <mask id="floor"><rect width="660" height="430" fill="url(#fade)" /></mask>
      </defs>
      {/* the floor */}
      <g mask="url(#floor)" stroke="#ffffff" strokeOpacity="0.13" strokeWidth="1">
        {grid.map((line, k) => <polyline key={k} points={pts(line)} fill="none" />)}
      </g>
      {/* the scene: two boxes */}
      {[big, small].map(([c, size], k) => (
        <g key={k} stroke="#8b94a3" strokeWidth="1" strokeLinejoin="round">
          {boxFaces(c, size).map((face, m) => <polygon key={m} points={pts(face.quad)} fill={shade(face.n)} />)}
        </g>
      ))}
      {/* the patches where they lie in 3D */}
      <polygon points={pts(surfel(pi, [1, 0, 0], [0, 1, 0]))} fill={CYAN} fillOpacity="0.35" stroke={CYAN} strokeWidth="1.4" />
      <polygon points={pts(surfel(pj, [0, 0, 1], [0, 1, 0]))} fill={AMBER} fillOpacity="0.35" stroke={AMBER} strokeWidth="1.4" />
      {/* rays from each camera through its patch to the anchor */}
      <polyline points={pts([ci.at, pi])} stroke={CYAN} strokeWidth="1.3" strokeDasharray="5 4" fill="none" />
      <polyline points={pts([cj.at, pj])} stroke={AMBER} strokeWidth="1.3" strokeDasharray="5 4" fill="none" />
      {frustum(ci, CYAN)}
      {frustum(cj, AMBER)}
      {/* relative position, anchor to anchor */}
      <line x1={ix} y1={iy} x2={jx} y2={jy} stroke="#ffffff" strokeWidth="2" markerEnd="url(#tip)" />
      <circle cx={ix} cy={iy} r="4.5" fill={CYAN} />
      <circle cx={jx} cy={jy} r="4.5" fill={AMBER} />
      {/* relative rotation, camera to camera */}
      <path d={`M${ax + 34} ${ay + 26}Q${(ax + bx) / 2} ${Math.max(ay, by) + 78} ${bx - 30} ${by + 30}`} fill="none" stroke="#a9b4c4" strokeWidth="1.6" strokeDasharray="6 5" markerStart="url(#tip2)" markerEnd="url(#tip2)" />
      <g fontSize="13" style={halo}>
        <text x={ix - 12} y={iy - 12} textAnchor="end" fill={CYAN} fontStyle="italic" fontSize="15">p<tspan dy="4" fontSize="10">i</tspan></text>
        <text x={jx + 12} y={jy - 10} fill={AMBER} fontStyle="italic" fontSize="15">p<tspan dy="4" fontSize="10">j</tspan></text>
        <text x={(ix + jx) / 2} y={(iy + jy) / 2 - 20} textAnchor="middle" fill="#ffffff" fontWeight="600">relative position</text>
        <text x={(ax + bx) / 2} y={Math.max(ay, by) + 44} textAnchor="middle" fill="#d3d9e3" fontWeight="600">relative rotation</text>
        <text x={ax} y={ay + 22} textAnchor="middle" fill={CYAN}>view i</text>
        <text x={bx} y={by + 24} textAnchor="middle" fill={AMBER}>view j</text>
      </g>
    </svg>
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


function Hero() {
  const [ref, p] = useProgress()
  return (
    <header ref={ref} className="relative mx-auto grid min-h-[min(92vh,900px)] max-w-[1240px] grid-cols-1 items-center gap-8 px-6 pt-10 pb-8 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="relative z-40 flex flex-col items-start gap-5">
        <GlassButton asChild size="sm" material="tinted" pull={false} className="pointer-events-none cursor-default bg-orange-600 !font-extrabold text-white">
          <span>Under Review</span>
        </GlassButton>
        <h1 className="font-serif text-[clamp(34px,4.6vw,58px)] leading-[1.03] font-medium tracking-[-0.015em]">
          Attend to the geometry, do not <Em>rasterize</Em> it.
        </h1>
        <p className={`max-w-[400px] font-mono text-[12.5px] leading-[1.75] ${MUTED}`}>
          Raster-Free View Synthesis with Point-Anchored Geometric Embeddings
        </p>
        <p className="text-[15px] text-[#d3d9e3]">
          Daeyeon Kim*, Jinhyeok Kim*, Sunghyun Cho
          <span className={`${LABEL} mt-1.5 block`}>POSTECH · * Equal contribution</span>
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <GlassButton disabled icon={icons.Paper} iconPosition="start">Paper (soon)</GlassButton>
          <GlassButton disabled icon={icons.Code} iconPosition="start">Code (soon)</GlassButton>
        </div>
      </div>

      {/* The wordmark in two lines with the subject in the gap: the upper line passes in front of it, the lower one behind. */}
      <div aria-label="RaViS" className="relative h-[clamp(380px,62vw,680px)] select-none min-[900px]:h-[min(78vh,720px)]">
        <div aria-hidden className="absolute top-[2%] right-0 z-30 font-serif text-[clamp(150px,23vw,330px)] leading-[0.8] font-medium tracking-[-0.04em] mix-blend-difference" style={{ transform: `translateY(${-p * 70}px)` }}>
          Ra
        </div>
        <div className="absolute inset-y-0 right-[4%] left-0 z-20" style={{ transform: `translateY(${(0.5 - p) * 90}px)` }}>
          <PointCloud noise={() => 0.012} className="h-full w-full" />
        </div>
        <div aria-hidden className="absolute right-0 bottom-[2%] z-10 font-serif text-[clamp(150px,23vw,330px)] leading-[0.8] font-medium tracking-[-0.04em] text-[#8f96a3]" style={{ transform: `translateY(${p * 90}px)` }}>
          ViS
        </div>
        <div className={`${LABEL} absolute bottom-0 left-0 z-40 leading-[1.9]`}>
          Estimated geometry · point cloud<br />Frozen VGGT-Ω · 205M trainable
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
    <div className="relative text-[15px] leading-[1.6]">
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
          Rasterizing estimated geometry copies its errors into the image. A <Em>hint</Em> for attention does not.
        </Head>
        <Reveal>
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-6 p-[22px]">
            <Flow label="RASTERIZATION-BASED SYNTHESIS">
              <Node title="Estimated geometry" />
              <Arrow />
              <Node title="Rasterize into the target view" />
              <Arrow />
              <Node title="Errors become pixels" tone="bad" />
            </Flow>
            <Rule />
            <Flow label="RAVIS">
              <Node title="Estimated geometry" />
              <Arrow />
              <Node title="Guide attention only" tone="key" />
              <Arrow />
              <Node title="Errors stay soft cues" tone="good" />
            </Flow>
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
              <PageFigure />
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
