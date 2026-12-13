import { useState, type ReactNode } from 'react'

import { GlassButton, GlassCard, type GlassOptics } from '@/components/liquid-glass'

import { Light, OwnLight } from './Light'

// Where the pictures are served from: the site's own /assets/, unless a build says otherwise.
const IMG: string = import.meta.env.VITE_IMG ?? '/assets/'

type Pub = {
  image: string
  alt: string
  fit?: 'cover' | 'contain'
  before?: string
  video?: string
  beforeLabel?: string
  afterLabel?: string
  tag?: string
  io?: boolean
  position?: string
  venue?: string
  title: string
  authors: string[]
  note?: string
  award?: string
  links: { label: 'Paper' | 'Code' | 'Project' | 'Dataset'; href: string }[]
  first: boolean
}

const ME = 'Daeyeon Kim'

const pubs: Pub[] = [
  {
    image: IMG + 'gg4d-poster.webp',
    video: IMG + 'gg4d.mp4',
    alt: 'GG4D teaser',
    venue: 'arXiv',
    title: 'GG4D: Geometry-Guided Dynamic Novel-View Synthesis',
    authors: ['Daeyeon Kim', 'Jinhyeok Kim', 'Jungeon Kim', 'Kyuwon Kim', 'Sunghyun Cho'],
    links: [
      { label: 'Project', href: 'https://daeyeonkr.github.io/publication/GG4D/' },
      { label: 'Paper', href: 'https://arxiv.org/abs/2612.12890' },
    ],
    first: true,
  },
  {
    image: IMG + 'ravis-fig3-sm.webp',
    alt: 'RaViS teaser',
    fit: 'contain',
    venue: 'Under Review',
    title: 'Raster-Free View Synthesis with Point-Anchored Geometric Embeddings',
    authors: ['Daeyeon Kim*', 'Jinhyeok Kim*', 'Sunghyun Cho'],
    note: '* Equal contribution',
    links: [
      { label: 'Project', href: '/publication/ravis/' },
    ],
    first: true,
  },
  {
    image: IMG + 'reon-io.webp',
    alt: 'Two input views and the synthesized novel view',
    io: true,
    venue: 'ECCV 2026',
    title: 'REON-NVS: Real-Time Online Novel-View Synthesis from Sparse-View Videos',
    authors: ['Daeyeon Kim', 'Jinhyeok Kim', 'Gangmin Kwon', 'Seungjoo Shin', 'Sunghyun Cho'],
    links: [
      { label: 'Project', href: 'https://daeyeonkr.github.io/publication/reon-nvs/' },
      { label: 'Paper', href: 'https://daeyeonkr.github.io/publication/reon-nvs/assets/reon-nvs.pdf' },
      { label: 'Code', href: 'https://github.com/daeyeonkr/REON-NVS' },
      { label: 'Dataset', href: 'https://huggingface.co/datasets/dkim011006/REON' },
    ],
    first: true,
  },
  {
    image: IMG + 'debir-out.webp',
    before: IMG + 'debir-in.webp',
    alt: 'DEBIR pipeline',
    position: '0 50%',
    venue: 'CVPR 2026',
    title: 'Dynamic Exposure Burst Image Restoration',
    authors: ['Woohyeok Kim', 'Jaesung Rim', 'Daeyeon Kim', 'Sunghyun Cho'],
    links: [
      { label: 'Project', href: 'https://woo525.github.io/DEBIR/' },
      { label: 'Paper', href: 'https://arxiv.org/abs/2603.21784' },
      { label: 'Code', href: 'https://github.com/woo525/DEBIR' },
    ],
    first: false,
  },
  {
    image: IMG + 'isp-out.webp',
    before: IMG + 'isp-in.webp',
    beforeLabel: '',
    tag: 'Error map',
    alt: 'Error maps of ParamISP and ours',
    venue: 'KCGS 2024',
    award: 'Undergraduate Outstanding Paper Award',
    title: 'Enhancing a Neural-Network-based ISP Model through Positional Encoding',
    authors: ['Daeyeon Kim', 'Woohyeok Kim', 'Sunghyun Cho'],
    links: [{ label: 'Paper', href: 'http://journal.cg-korea.org/archive/view_article?pid=jkcgs-30-3-81' }],
    first: true,
  },
]

// First-author cards are silver glass , the rest neutral dark glass.
export const SILVER: GlassOptics = { dark: { tintColor: '#666c78', tint: 0.22, borderColor: '#ffffff', borderAlpha: 0.8 } }
// The mark before a section title: real glass, clearer than the cards, over its own small light (.mark-light).
export const MARK: GlassOptics = { borderWidth: 0.4, rimWidth: 0.4, dark: { tintColor: '#20242c', tint: 0.1, borderColor: '#ffffff', borderAlpha: 0.3 } }
export const PLAIN: GlassOptics = { dark: { tintColor: '#12151d', tint: 0.74, borderAlpha: 0.28 } }

export const icons: Record<string, ReactNode> = {
  Paper: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5M9 13h6M9 17h6" />
    </svg>
  ),
  Code: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
    </svg>
  ),
  Project: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.2 3 14.800 0 18M12 3c-3 3.200-3 14.800 0 18" />
    </svg>
  ),
  Dataset: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="12" cy="6" rx="8" ry="3" />
      <path d="M4 6v6c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12v6c0 1.700 3.600 3 8 3s8-1.300 8-3v-6" />
    </svg>
  ),
}


// A card of glass. `data-pane` (its corner radius in px) is what Light cuts its picture to.
export function Pane({ children, optics, radius, outer = '', className = '', ownLight = false }: { children: ReactNode; optics: GlassOptics; radius: number; outer?: string; className?: string; ownLight?: boolean }) {
  return (
    <div data-pane={radius} data-own-light={ownLight ? '' : undefined} className={`relative ${outer}`}>
      {ownLight && <OwnLight radius={radius} />}
      <GlassCard live optics={optics} className={`h-full ${className}`} style={{ borderRadius: radius }}>
        {children}
      </GlassCard>
    </div>
  )
}

export function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 font-serif text-[25px] font-medium tracking-[-0.3px]">
      <span aria-hidden className="relative block h-[28px] w-[11px] flex-none -translate-y-[4px]">
        <span className="mark-light" />
        <GlassCard live optics={MARK} className="h-full w-full" style={{ borderRadius: 6 }}>
          {null}
        </GlassCard>
      </span>
      {children}
    </h2>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-[18px]">
      <H2>{title}</H2>
      {children}
    </section>
  )
}

function Info({ title, lines, logo }: { title: string; lines: string[]; logo?: string }) {
  return (
    <Pane optics={PLAIN} radius={22} className="flex items-center gap-[18px] px-[22px] py-[18px]">
      {logo && <img src={logo} alt="POSTECH" className="h-[56px] w-[56px] flex-none rounded-full" />}
      <div className="min-w-0">
        <div className="mb-0.5 text-[17px] font-semibold">{title}</div>
        {lines.map((line) => (
          <div key={line} className="text-sm text-[#a9b4c4]">
            {line}
          </div>
        ))}
      </div>
    </Pane>
  )
}

function Venue({ pub }: { pub: Pub }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <GlassButton asChild size="sm" material="tinted" pull={false} className="pointer-events-none min-w-[44px] cursor-default bg-orange-600 !font-extrabold text-white">
        <span>{pub.venue ?? ''}</span>
      </GlassButton>
      {pub.award && <span className="text-[14.5px] font-semibold text-[#f5c451]">★ {pub.award}</span>}
    </div>
  )
}

function Publication({ pub }: { pub: Pub }) {
  return (
    <Pane optics={pub.first ? SILVER : PLAIN} radius={28} outer="@container" className="flex flex-col gap-x-6 gap-y-[18px] p-[18px] @min-[600px]:flex-row @min-[600px]:items-center @min-[600px]:p-[22px]">
      {pub.before ? (
        <div className="@container relative aspect-[255/192] w-full flex-none overflow-hidden rounded-2xl @min-[600px]:w-[255px] shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
          <style>{'@keyframes ba-w{0%,100%{width:22%}50%{width:78%}}@media (prefers-reduced-motion:reduce){.ba-a{animation:none!important}}'}</style>
          <img src={pub.image} alt={pub.alt} className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute bottom-2 rounded-md bg-[#e8590c] px-2 py-1 text-[13px] font-extrabold leading-none right-2 text-white">{pub.afterLabel ?? 'Ours'}</span>
          <div className="ba-a absolute inset-y-0 left-0 overflow-hidden border-r-2 border-white" style={{ width: '50%', animation: 'ba-w 7s ease-in-out infinite' }}>
            <img src={pub.before} alt="" className="h-full w-[100cqw] max-w-none object-cover" />
            {pub.beforeLabel !== '' && (
              <span className="absolute bottom-2 rounded-md bg-black px-2 py-1 text-[13px] font-extrabold leading-none left-2 text-white">{pub.beforeLabel ?? 'Input'}</span>
            )}
          </div>
          {pub.tag && <span className="absolute top-2 left-2 rounded-md bg-black px-2 py-1 text-[13px] leading-none font-extrabold text-white">{pub.tag}</span>}
        </div>
      ) : pub.video ? (
        <video ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}) } }} src={pub.video} poster={pub.image} aria-label={pub.alt} autoPlay loop muted playsInline preload="metadata" className="aspect-[255/192] w-full flex-none rounded-2xl bg-white @min-[600px]:w-[255px] object-cover shadow-[0_4px_14px_rgba(0,0,0,0.45)]" />
      ) : pub.io ? (
        <div className="@container relative aspect-[255/192] w-full flex-none overflow-hidden rounded-2xl @min-[600px]:w-[255px] shadow-[0_4px_14px_rgba(0,0,0,0.45)]">
          <img src={pub.image} alt={pub.alt} className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute rounded-md px-1.5 py-[3px] text-[11px] font-extrabold leading-none text-white top-1.5 left-1.5 bg-black">View 1</span>
          <span className="absolute rounded-md px-1.5 py-[3px] text-[11px] font-extrabold leading-none text-white top-[53.6%] left-1.5 bg-black">View 2</span>
          <span className="absolute top-2 left-[40.8%] rounded-md bg-[#e8590c] px-2 py-1 text-[13px] leading-none font-extrabold text-white">Ours</span>
          <span className="absolute top-1/2 left-[37.6%] flex h-[26px] w-[26px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#e8590c] shadow-[0_2px_8px_rgba(0,0,0,0.55)]" aria-hidden="true">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 7h9M7.5 3l4 4-4 4" /></svg>
          </span>
        </div>
      ) : (
      <img
          src={pub.image}
          alt={pub.alt}
          className="aspect-[255/192] w-full flex-none rounded-2xl bg-white @min-[600px]:w-[255px] shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
          style={{ objectFit: pub.fit ?? 'cover', objectPosition: pub.position }}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2 self-stretch">
        <Venue pub={pub} />
        <div className="my-auto flex flex-col gap-2">
          <h3 className="font-serif text-[20px] font-semibold leading-[1.3] @min-[600px]:text-[22px] tracking-[-0.2px]">{pub.title}</h3>
          <p className={`text-[13.5px] ${pub.first ? 'text-[#d3d9e3]' : 'text-[#a9b4c4]'}`}>
            {pub.authors.map((author, i) => (
              <span key={author}>
                {i > 0 && ', '}
                {author.replace('*', '') === ME ? <strong className="font-semibold text-white">{author}</strong> : author}
              </span>
            ))}
          </p>
          {pub.note && <p className={`text-xs ${pub.first ? 'text-[#bcc4d0]' : 'text-[#8b97a8]'}`}>{pub.note}</p>}
        </div>
        {pub.links.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {pub.links.map((link) => (
              <GlassButton key={link.label} asChild size="sm" icon={icons[link.label]} iconPosition="start">
                <a href={link.href}>{link.label}</a>
              </GlassButton>
            ))}
          </div>
        )}
      </div>
    </Pane>
  )
}

// The address is not written on the page; the mail button copies it.
function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const address = ['dkim011006', 'postech.ac.kr'].join('@')
    try {
      await navigator.clipboard.writeText(address)
    } catch {
      // No clipboard permission (an embedded frame, an old browser): the old way.
      const area = document.createElement('textarea')
      area.value = address
      area.style.cssText = 'position:fixed;opacity:0'
      document.body.append(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }
  return (
    <>
      <div className="mt-1 flex items-center gap-2">
        <GlassButton onClick={copy} aria-label="Copy email address" title="Copy email address" className="w-10 !px-0">
          {copied ? (
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.500l4.500 4.500L19 7.500" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2.500" />
              <path d="M3.500 7l8.500 6 8.500-6" />
            </svg>
          )}
        </GlassButton>
              <GlassButton asChild material="tinted" className="w-10 bg-[#0a55c4] !px-0 text-white">
                <a href="https://www.linkedin.com/in/daeyeon-kim-879247331" aria-label="LinkedIn">
                  <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
                    <path d="M4.980 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM3 9.750h4V21H3zM9.500 9.750h3.800v1.600c.600-1.100 2-1.900 3.700-1.900 3.300 0 4 2.100 4 5V21h-4v-5.700c0-1.400-.300-2.500-1.700-2.500s-1.800 1-1.800 2.500V21h-4z" />
                  </svg>
                </a>
              </GlassButton>
        <GlassButton asChild material="tinted" className="w-10 bg-white !px-0 text-[#4285f4]">
          <a href="https://scholar.google.com/citations?user=IXeWMPIAAAAJ" target="_blank" rel="noreferrer" aria-label="Google Scholar" title="Google Scholar">
            <svg viewBox="0 0 24 24" aria-hidden fill="currentColor">
              <path d="M12 3 1.500 9.500 12 16l8.500-5.260V16.500h2v-7zM5.500 13.800V17c0 1.900 2.900 3.500 6.500 3.500s6.500-1.600 6.500-3.500v-3.200L12 17.850z" />
            </svg>
          </a>
        </GlassButton>
        <span aria-live="polite" className={`ml-1 text-xs text-[#8fe4ff] transition-opacity duration-200 ${copied ? 'opacity-100' : 'opacity-0'}`}>
          Email copied
        </span>
      </div>
    </>
  )
}

export default function App() {
  return (
    <div className="relative">
      <Light />
      <div className="mx-auto flex max-w-[1420px] flex-wrap items-start gap-x-10 gap-y-9 px-4 pt-5 pb-14 min-[640px]:px-6 min-[640px]:pt-8 text-[15px] leading-[1.6]">
        <Pane ownLight optics={PLAIN} radius={32} outer="flex-[1_1_280px] min-[928px]:max-w-[320px] min-[928px]:sticky min-[928px]:top-6" className="flex flex-col gap-[18px] p-[22px]">
          <div className="flex items-center gap-[18px] min-[928px]:flex-col min-[928px]:items-stretch">
            <img src={IMG + '4ad99913-sm.webp'} alt="Daeyeon Kim" className="aspect-[4/5] w-[112px] flex-none rounded-[18px] min-[928px]:w-full min-[928px]:rounded-[22px] object-cover object-[50%_20%] shadow-[0_8px_24px_rgba(0,0,0,0.5)]" />
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="mb-1.5 font-serif text-[31px] leading-[1.1] tracking-[-0.6px]">Daeyeon Kim</h1>
              <div className="text-[13px] font-medium">M.S. Student</div>
              <a className="link text-[13px]" href="https://cg.postech.ac.kr/">
                Computer Graphics Lab, POSTECH
              </a>
              <div className="text-[13px] text-[#a9b4c4]">
                Advised by{' '}
                <a className="link" href="https://www.scho.pe.kr/home">
                  Prof. Sunghyun Cho
                </a>
              </div>
            </div>
          </div>
          <div aria-hidden className="h-px bg-linear-to-r from-white/0 via-white/20 to-white/0" />
          <div className="flex flex-col gap-2.5">
            <div className="text-[11px] font-semibold tracking-[1.6px] text-[#8b97a8]">CONTACT</div>
            <Contact />
          </div>
        </Pane>

        <main className="flex min-w-0 flex-[999_1_560px] flex-col gap-11 pt-3.5">
          <section className="flex flex-col gap-3.5">
            <H2>About</H2>
            <Pane optics={PLAIN} radius={22} className="px-[22px] py-[18px] text-base leading-[1.75] text-[#e6ebf3]">
              I am an M.S. student at{' '}
              <a className="link" href="https://cg.postech.ac.kr/">
                POSTECH Computer Graphics Lab
              </a>
              , advised by{' '}
              <a className="link" href="https://www.scho.pe.kr/home">
                Prof. Sunghyun Cho
              </a>
              . I work on reconstructing and rendering the visual world from images and videos, including novel view synthesis, 3D reconstruction, and image restoration.
            </Pane>
          </section>
          <Section title="Publications">
            <div className="grid gap-[18px] min-[1100px]:auto-rows-fr">
              {pubs.map((pub) => (
                <Publication key={pub.title} pub={pub} />
              ))}
            </div>
          </Section>
          <Section title="Awards">
            <Info title="Undergraduate Outstanding Paper Award" lines={['KCGS 2024, Korea · Jul. 2024', 'For “Enhancing a Neural-Network-based ISP Model through Positional Encoding”']} />
          </Section>
          <Section title="Education">
            <Pane optics={PLAIN} radius={22} className="px-[26px] py-[22px]">
              <div className="mb-4 flex items-center gap-4">
                <img src={IMG + 'postech.webp'} alt="" className="h-[60px] w-[60px] flex-none rounded-full shadow-[0_4px_14px_rgba(0,0,0,0.5)]" />
                <div className="min-w-0">
                  <div className="font-serif text-[23px] leading-[1.15] font-semibold tracking-[-0.2px]">POSTECH</div>
                  <div className="text-sm text-[#a9b4c4]">Pohang University of Science and Technology</div>
                </div>
              </div>
              <ol className="relative ml-[29px] border-l border-white/20">
                {[
                  ['M.S. in Computer Science & Engineering', 'Feb. 2025 – Present', true],
                  ['B.S. in Computer Science & Engineering', 'Feb. 2020 – Feb. 2025', false],
                ].map(([deg, when, now]) => (
                  <li key={deg as string} className="relative flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 py-2.5 pl-[33px]">
                    <span className={`absolute top-[24px] left-0 h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full ${now ? 'bg-[#ff8a4c] shadow-[0_0_0_4px_rgba(255,138,76,0.2)]' : 'border-2 border-[#8b97a8] bg-[#14171d]'}`} />
                    <span className="text-[17px] font-semibold">{deg}</span>
                    <span className="flex-none text-sm text-[#a9b4c4] tabular-nums">{when}</span>
                  </li>
                ))}
              </ol>
            </Pane>
          </Section>
          <Section title="Certifications">
            <Info title="Certified Accounting Manager (CAM)" lines={['Samil PwC · 2023']} />
          </Section>
          <Section title="Military Service">
            <Info title="Republic of Korea Army" lines={['Aug. 2022 – Jan. 2024', '15th Infantry Division Artillery Brigade, Target Acquisition Battery · Hwacheon, Gangwon-do']} />
          </Section>
          <footer className="text-xs text-[#8b97a8]">© 2026 Daeyeon Kim · Pohang, Republic of Korea</footer>
        </main>
      </div>
    </div>
  )
}
