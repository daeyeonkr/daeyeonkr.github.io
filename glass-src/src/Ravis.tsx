import { useEffect, useRef, useState, type ReactNode } from 'react'

import { GlassButton } from '@/components/liquid-glass'

import { icons, Pane, PLAIN, Section, SILVER } from './App'
import { Light } from './Light'

// Where the videos are served from: the page's own folder, unless a build says otherwise.
const VID: string = import.meta.env.VITE_VID ?? '/publication/ravis/videos/'

const MUTED = 'text-[#a9b4c4]'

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

// Two patches seen from two cameras, each anchored at its own 3D point.
function PageFigure() {
  return (
    <svg viewBox="0 0 520 300" role="img" aria-label="Two image patches anchored at their own 3D points, related by a relative rotation and a relative position" className="w-full">
      <defs>
        <marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" fill="#8fe4ff" />
        </marker>
        <marker id="tip2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 10 5 0 10z" fill="#ffb37a" />
        </marker>
      </defs>
      {/* the surface the two views look at */}
      <path d="M70 92C150 40 250 120 330 70s110-10 130 14" fill="none" stroke="#5d6675" strokeWidth="2.5" strokeLinecap="round" />
      <text x="250" y="118" textAnchor="middle" fill="#8b97a8" fontSize="12">scene surface</text>
      {/* camera i */}
      <g stroke="#d3d9e3" strokeWidth="1.8" fill="none" strokeLinejoin="round">
        <path d="M96 262 60 212h72z" />
        <path d="M424 262l-36-50h72z" />
      </g>
      <rect x="84" y="205" width="16" height="7" fill="#8fe4ff" />
      <rect x="424" y="205" width="16" height="7" fill="#ffb37a" />
      <text x="96" y="282" textAnchor="middle" fill="#d3d9e3" fontSize="13">view i</text>
      <text x="424" y="282" textAnchor="middle" fill="#d3d9e3" fontSize="13">view j</text>
      {/* rays to the anchors */}
      <path d="M92 208 176 84" stroke="#8fe4ff" strokeWidth="1.4" strokeDasharray="5 5" />
      <path d="M432 208 352 62" stroke="#ffb37a" strokeWidth="1.4" strokeDasharray="5 5" />
      <circle cx="176" cy="82" r="7" fill="#8fe4ff" />
      <circle cx="352" cy="62" r="7" fill="#ffb37a" />
      <text x="158" y="66" textAnchor="end" fill="#8fe4ff" fontSize="14" fontStyle="italic">p<tspan dy="4" fontSize="10">i</tspan></text>
      <text x="366" y="50" fill="#ffb37a" fontSize="14" fontStyle="italic">p<tspan dy="4" fontSize="10">j</tspan></text>
      {/* relative position */}
      <path d="M188 104Q262 150 340 80" fill="none" stroke="#8fe4ff" strokeWidth="2" markerEnd="url(#tip)" />
      <text x="262" y="150" textAnchor="middle" fill="#f2f5f9" fontSize="13" fontWeight="600">relative position</text>
      <text x="262" y="168" textAnchor="middle" fill="#a9b4c4" fontSize="13" fontStyle="italic">R<tspan dy="4" fontSize="9">i</tspan><tspan dy="-4"> (p</tspan><tspan dy="4" fontSize="9">j</tspan><tspan dy="-4"> − p</tspan><tspan dy="4" fontSize="9">i</tspan><tspan dy="-4">)</tspan></text>
      {/* relative rotation */}
      <path d="M140 244Q260 206 380 244" fill="none" stroke="#ffb37a" strokeWidth="2" strokeDasharray="6 5" markerStart="url(#tip2)" markerEnd="url(#tip2)" />
      <text x="260" y="246" textAnchor="middle" fill="#f2f5f9" fontSize="13" fontWeight="600">relative rotation</text>
      <text x="260" y="264" textAnchor="middle" fill="#a9b4c4" fontSize="13" fontStyle="italic">R<tspan dy="4" fontSize="9">i</tspan><tspan dy="-4"> R</tspan><tspan dy="4" fontSize="9">j</tspan><tspan dy="-9" fontSize="9">⊤</tspan></text>
    </svg>
  )
}

type Table = { name: string; note: string; groups: string[]; rows: [string, ...string[]][] }

const metrics = ['PSNR ↑', 'SSIM ↑', 'LPIPS ↓']

const tables: Table[] = [
  {
    name: 'RealEstate10K',
    note: 'Two context views, 256×256, every method on GFM-estimated camera poses. Baselines run from their official checkpoints. LagerNVS fine-tunes its whole GFM encoder and has about 5× more trainable parameters.',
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
    note: '256×448 with 2, 4 or 16 context views. All baselines re-trained in one codebase under the same data, schedule, frozen GFM and GFM-estimated poses, with a comparable number of trainable parameters.',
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
    note: 'The DL3DV-trained models evaluated on three unseen datasets without any fine-tuning, on GFM-estimated poses.',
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
      <p className={`text-[13px] ${MUTED}`}>{table.note} RaViS is best on every metric in this table.</p>
    </Pane>
  )
}

// PSNR at the strongest level of each perturbation of the GFM geometry (600 RealEstate10K scenes).
const perturbed: [string, number, number][] = [
  ['No perturbation', 26.27, 28.28],
  ['Pixel depth noise', 22.5, 25.88],
  ['Missing target anchors', 25.84, 27.72],
  ['Block outliers', 25.75, 27.05],
  ['Low-frequency depth error', 25.18, 26.26],
]
const AXIS = [20, 29]

function Bars() {
  const width = (v: number) => `${((v - AXIS[0]) / (AXIS[1] - AXIS[0])) * 100}%`
  return (
    <div className="flex flex-col gap-3.5">
      {perturbed.map(([name, pvsm, ours]) => (
        <div key={name} className="grid grid-cols-1 items-center gap-x-4 gap-y-1 min-[640px]:grid-cols-[190px_1fr]">
          <div className="text-[13.5px] font-medium">{name}</div>
          <div className="flex flex-col gap-1">
            {([['PVSM', pvsm, 'bg-[#5d6675]'], ['RaViS', ours, 'bg-orange-600']] as const).map(([who, value, colour]) => (
              <div key={who} className="flex items-center gap-2">
                <div className="h-[14px] flex-1 overflow-hidden rounded-full bg-white/[0.05]">
                  <div className={`h-full rounded-full ${colour}`} style={{ width: width(value) }} />
                </div>
                <div className={`w-[92px] flex-none text-[12.5px] tabular-nums ${who === 'RaViS' ? 'font-bold text-white' : MUTED}`}>
                  {who} {value.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[12px] text-[#8b97a8]">PSNR in dB. The bars start at {AXIS[0]} dB, not at zero.</p>
    </div>
  )
}

const bibtex = `@article{kim2026ravis,
  title   = {Raster-Free View Synthesis with Point-Anchored Geometric Embeddings},
  author  = {Kim, Daeyeon and Kim, Jinhyeok and Cho, Sunghyun},
  note    = {Under review},
  year    = {2026}
}`

const stats: [string, string][] = [
  ['+1.4 dB', 'PSNR over the strongest baseline on RealEstate10K'],
  ['up to +1.8 dB', 'PSNR on DL3DV with 2 to 16 context views'],
  ['3 of 3', 'unseen datasets where it transfers best, zero-shot'],
]

export default function Ravis() {
  return (
    <div className="relative">
      <Light />
      <div className="mx-auto flex max-w-[1080px] flex-col gap-10 px-6 pt-8 pb-16 text-[15px] leading-[1.6]">
        <Pane optics={SILVER} radius={32} className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <GlassButton asChild size="sm" material="tinted" pull={false} className="pointer-events-none cursor-default bg-orange-600 !font-extrabold text-white">
            <span>Under Review</span>
          </GlassButton>
          <h1 className="font-serif text-[64px] leading-none font-semibold tracking-[-1.5px]">RaViS</h1>
          <p className="max-w-[760px] font-serif text-[25px] leading-[1.25] font-medium tracking-[-0.3px]">Raster-Free View Synthesis with Point-Anchored Geometric Embeddings</p>
          <p className="text-[16px] text-[#d3d9e3]">
            Daeyeon Kim*, Jinhyeok Kim*, Sunghyun Cho
            <span className="mt-0.5 block text-[13.5px] text-[#bcc4d0]">POSTECH · * Equal contribution</span>
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <GlassButton disabled icon={icons.Paper} iconPosition="start">Paper (soon)</GlassButton>
            <GlassButton disabled icon={icons.Code} iconPosition="start">Code (soon)</GlassButton>
            <GlassButton asChild icon={icons.Project} iconPosition="start">
              <a href="/">Home</a>
            </GlassButton>
          </div>
        </Pane>

        <Section title="TL;DR">
          <Pane optics={PLAIN} radius={28} className="p-[22px]">
            <p className="font-serif text-[21px] leading-[1.45]">
              Geometry from a foundation model is never exact, and rasterizing it paints its errors straight into the image. <b className="font-semibold">RaViS attends to the geometry instead of rasterizing it</b>, so a transformer learns from data how far to trust each 3D cue.
            </p>
          </Pane>
          <div className="grid grid-cols-1 gap-[18px] min-[760px]:grid-cols-3">
            {stats.map(([value, what]) => (
              <Pane key={value} optics={PLAIN} radius={22} className="px-[22px] py-[18px]">
                <div className="font-serif text-[31px] leading-[1.15] font-semibold tracking-[-0.5px]">{value}</div>
                <div className={`text-sm ${MUTED}`}>{what}</div>
              </Pane>
            ))}
          </div>
        </Section>

        <Section title="Attend to the geometry, do not rasterize it">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-6 p-[22px]">
            <Flow label="RASTERIZATION-BASED SYNTHESIS">
              <Node title="Estimated geometry">Poses and depth from a geometry foundation model, with small errors</Node>
              <Arrow />
              <Node title="Rasterize into the target view">Gaussians or a point-cloud image</Node>
              <Arrow />
              <Node title="Errors become pixels" tone="bad">Misaligned points show up as overlapping copies and holes</Node>
            </Flow>
            <div aria-hidden className="h-px bg-linear-to-r from-white/0 via-white/20 to-white/0" />
            <Flow label="RAVIS">
              <Node title="Estimated geometry">The same poses and depth, the same errors</Node>
              <Arrow />
              <Node title="Guide attention only" tone="key">PAGE tells every attention layer how patches relate in 3D</Node>
              <Arrow />
              <Node title="Errors stay soft cues" tone="good">The geometry is never image content, so nothing is copied into the output</Node>
            </Flow>
          </Pane>
        </Section>

        <Section title="Method">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <Flow label="PIPELINE">
              <Node title="Inputs">Multi-view context images and a target camera</Node>
              <Arrow />
              <Node title="Frozen GFM (VGGT-Ω)">One forward pass gives depth, cameras and image latents. No external camera parameters are used</Node>
              <Arrow />
              <Node title="Synthesis transformer" tone="key">Tokens are the latents plus Plücker rays. 3D points enter only through PAGE, in every attention layer</Node>
              <Arrow />
              <Node title="Target view" tone="good">Decoded straight from the target tokens</Node>
            </Flow>
            <p className={`text-sm ${MUTED}`}>
              The context tokens carry features the GFM already computes while estimating geometry, a geometry feature fused by a trainable DPT decoder and an appearance feature from an early encoder layer, so no separate image encoder is needed. Target tokens carry only the rays of the target camera.
            </p>
          </Pane>
        </Section>

        <Section title="Point-Anchored Geometric Embedding">
          <Pane optics={PLAIN} radius={28} className="grid grid-cols-1 items-center gap-6 p-[22px] min-[860px]:grid-cols-[1fr_1.05fr]">
            <div className="flex flex-col gap-3">
              <p>
                Earlier relative embeddings describe each token by its <i>camera</i>, so every pair of patches from two views shares one and the same term. PAGE anchors each token at the <b className="font-semibold">estimated 3D point of its own patch</b>.
              </p>
              <p className={MUTED}>
                Two patches then meet in attention through two quantities, the relative rotation of their cameras and the position of one patch's point as seen from the other. Both stay unchanged when the whole scene is rotated or moved, so the arbitrary global frame of the GFM does not matter.
              </p>
              <p className={MUTED}>
                The embedding has no parameters, is computed once from the GFM output and plugs into standard attention. Target patches get their anchor from projected context depth, and fall back to the camera center where no point lands.
              </p>
            </div>
            <PageFigure />
          </Pane>
        </Section>

        <Section title="Comparison along camera paths">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <p className={`text-sm ${MUTED}`}>
              All four methods render the same 90-frame path, from a context view through a real target view to another context view, with a fixed context set. The first three scenes are DL3DV with 4 context views, the last two RealEstate10K with 2.
            </p>
            {['cmp_1', 'cmp_2', 'cmp_3'].map((name) => (
              <Clip key={name} file={name + '.mp4'} crop={1804 / 256} labels={['LVSM', 'LagerNVS', 'PVSM', 'RaViS (Ours)']} />
            ))}
            <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-2">
              {['cmp_4', 'cmp_5'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={1036 / 256} labels={['LVSM', 'LagerNVS', 'PVSM', 'RaViS (Ours)']} />
              ))}
            </div>
          </Pane>
        </Section>

        <Section title="What the geometry looks like">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <p className={`text-sm ${MUTED}`}>
              Two context views and the GFM predictions are computed once and kept fixed while only the target camera moves. The projected context depth has holes and errors, and the red patches have no 3D point at all, yet the rendering stays clean.
            </p>
            <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-2">
              {['re10k_traj_1', 're10k_traj_3', 're10k_traj_4', 're10k_traj_6'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={3} labels={['RaViS (Ours)', 'Projected depth', 'Fallback patches']} />
              ))}
            </div>
          </Pane>
        </Section>

        <Section title="Zero-shot on unseen datasets">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <p className={`text-sm ${MUTED}`}>
              The DL3DV-trained model on MipNeRF360 and Free without fine-tuning. Each frame is rendered from its 4 nearest of 16 context views, and a red border marks the frames where that set has just changed.
            </p>
            <div className="grid grid-cols-1 gap-5 min-[860px]:grid-cols-2">
              {['zs_mipnerf360_garden', 'zs_mipnerf360_kitchen', 'zs_free_road'].map((name) => (
                <Clip key={name} file={name + '.mp4'} crop={902 / 256} labels={['RaViS (Ours)', 'Ground truth']} />
              ))}
            </div>
          </Pane>
        </Section>

        <Section title="Numbers">
          <Numbers />
        </Section>

        <Section title="When the geometry gets worse">
          <Pane optics={PLAIN} radius={28} className="flex flex-col gap-5 p-[22px]">
            <p className={`text-sm ${MUTED}`}>
              Errors are injected into the GFM geometry only, with poses and latent features fixed, and compared against PVSM, which conditions on a rasterized point cloud of the same geometry. Shown at the strongest level of each perturbation.
            </p>
            <Bars />
          </Pane>
        </Section>

        <Section title="BibTeX">
          <Pane optics={PLAIN} radius={22} className="px-[22px] py-[18px]">
            <pre className="overflow-x-auto text-[13px] leading-[1.6] text-[#c3cbd7]">{bibtex}</pre>
          </Pane>
        </Section>
      </div>
    </div>
  )
}
