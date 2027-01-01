import { useState, type ComponentProps, type ReactNode } from 'react'

import { GlassButton, GlassCard, GlassLayer, type GlassOptics } from '@/components/liquid-glass'
import { Dots } from './Dots'
import { Board } from './Board'
import { FIGURES } from './figures'

const ME = 'Daeyeon Kim'
type Pub = { title: string; authors: string[]; venue: string; award?: string; links: [keyof typeof icons, string][] }

const line = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const icons = {
  Paper: <svg {...line}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></svg>,
  Code: <svg {...line}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></svg>,
  Project: <svg {...line}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></svg>,
  Dataset: <svg {...line}><ellipse cx="12" cy="6" rx="8" ry="3" /><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" /></svg>,
}

const pubs: Pub[] = [
  {
    "title": "GG4D: Geometry-Guided Dynamic Novel-View Synthesis",
    "authors": [
      "Daeyeon Kim",
      "Jinhyeok Kim",
      "Jungeon Kim",
      "Kyuwon Kim",
      "Sunghyun Cho"
    ],
    "venue": "arXiv",
    "links": [
      [
        "Project",
        "https://daeyeonkr.github.io/publication/GG4D/"
      ],
      [
        "Paper",
        "https://arxiv.org/abs/2612.12890"
      ]
    ]
  },
  {
    "title": "Raster-Free View Synthesis with Point-Anchored Geometric Embeddings",
    "authors": [
      "Daeyeon Kim*",
      "Jinhyeok Kim*",
      "Sunghyun Cho"
    ],
    "venue": "ICLR 2027",
    "links": [
      [
        "Project",
        "https://daeyeonkr.github.io/publication/ravis/"
      ],
      [
        "Paper",
        "https://arxiv.org/abs/2612.47825"
      ]
    ]
  },
  {
    "title": "REON-NVS: Real-Time Online Novel-View Synthesis from Sparse-View Videos",
    "authors": [
      "Daeyeon Kim",
      "Jinhyeok Kim",
      "Gangmin Kwon",
      "Seungjoo Shin",
      "Sunghyun Cho"
    ],
    "venue": "ECCV 2026",
    "links": [
      [
        "Project",
        "https://daeyeonkr.github.io/publication/reon-nvs/"
      ],
      [
        "Paper",
        "https://daeyeonkr.github.io/publication/reon-nvs/assets/reon-nvs.pdf"
      ],
      [
        "Code",
        "https://github.com/daeyeonkr/REON-NVS"
      ],
      [
        "Dataset",
        "https://huggingface.co/datasets/dkim011006/REON"
      ]
    ]
  },
  {
    "title": "Dynamic Exposure Burst Image Restoration",
    "authors": [
      "Woohyeok Kim",
      "Jaesung Rim",
      "Daeyeon Kim",
      "Sunghyun Cho"
    ],
    "venue": "CVPR 2026",
    "links": [
      [
        "Project",
        "https://woo525.github.io/DEBIR/"
      ],
      [
        "Paper",
        "https://arxiv.org/abs/2603.21784"
      ],
      [
        "Code",
        "https://github.com/woo525/DEBIR"
      ]
    ]
  },
  {
    "title": "Enhancing a Neural-Network-based ISP Model through Positional Encoding",
    "authors": [
      "Daeyeon Kim",
      "Woohyeok Kim",
      "Sunghyun Cho"
    ],
    "venue": "KCGS 2024",
    "award": "Undergraduate Outstanding Paper Award",
    "links": [
      [
        "Paper",
        "http://journal.cg-korea.org/archive/view_article?pid=jkcgs-30-3-81"
      ]
    ]
  }
]

// The kit's card with a little less white in it, so the whale shows, and one thin navy line at its rim.
const RIM: GlassOptics = { borderColor: '#4a6596', borderAlpha: 0.7, borderWidth: 1.1, saturation: 1.1 }
function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <GlassCard live tint={0.5} optics={RIM} className={`card ${className} !text-(--ink)`} style={{ borderRadius: 22 }}>
      {children}
    </GlassCard>
  )
}

// The kit's small button (GlassButton), standing on its GlassLayer directly: that is the only way to ask for
// `live`, and without it the glass keeps an old picture while the whale swims by underneath.
const BUTTON = 'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/10 bg-white/60 font-semibold whitespace-nowrap shadow-sm outline-none select-none backdrop-blur-md focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 [&_svg]:shrink-0 text-(--deep)'
const SMALL = 'h-8 gap-1.5 px-4 text-[14px] [&_svg]:size-3.5'
const ROUND = 'size-10 [&_svg]:size-5'
function Glass() {
  return <GlassLayer material="clear" live />
}
function LinkButton({ className, children, tinted, ...rest }: ComponentProps<'a'> & { tinted?: boolean }) {
  return <a data-glass-host="" className={`${BUTTON} ${className}`} {...rest}>{tinted ? <GlassLayer material="tinted" live /> : <Glass />}{children}</a>
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <div className="head">
        <h2 aria-label={title}><Dots text={title.toUpperCase()} /></h2>
      </div>
      {children}
    </section>
  )
}

function Contact() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const address = ['dkim011006', 'postech.ac.kr'].join('@')
    try {
      await navigator.clipboard.writeText(address)
    } catch {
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
    <div className="contact">
      <LinkButton href="/assets/CV_Daeyeon_Kim.pdf" aria-label="CV (PDF)" title="CV (PDF)" className={`${ROUND} text-[14px] !font-extrabold`}>CV</LinkButton>
      <button type="button" data-glass-host="" onClick={copy} aria-label="Copy email address" title="Copy email address" className={`${BUTTON} ${ROUND}`}>
        <Glass />
        <svg {...line}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" /></svg>
      </button>
      <LinkButton href="https://www.linkedin.com/in/daeyeon-kim-879247331" aria-label="LinkedIn" title="LinkedIn" tinted className={`${ROUND} !bg-[#0a66c2] !text-white`}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6c.6-1.1 2-1.9 3.7-1.9 3.3 0 4 2.1 4 5V21h-4v-5.7c0-1.4-.3-2.5-1.7-2.5s-1.8 1-1.8 2.5V21h-4z" /></svg>
      </LinkButton>
      <LinkButton href="https://scholar.google.com/citations?user=IXeWMPIAAAAJ" aria-label="Google Scholar" title="Google Scholar" tinted className={`${ROUND} !bg-white !text-[#4285f4]`}>
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 3 1.5 9.5 12 16l8.5-5.26V16.5h2v-7zM5.5 13.8V17c0 1.9 2.9 3.5 6.5 3.5s6.5-1.6 6.5-3.5v-3.2L12 17.85z" /></svg>
      </LinkButton>
      <span className="note" aria-live="polite">{copied ? 'Email copied' : ''}</span>
    </div>
  )
}

function Publication({ pub, figure }: { pub: Pub; figure: (typeof FIGURES)[number] }) {
  return (
    <Card className="pub">
      <figure className={figure.cls} dangerouslySetInnerHTML={{ __html: figure.html }} />
      <div className="text">
        <div className="top">
          <GlassButton asChild size="sm" material="tinted" pull={false} className="pointer-events-none min-w-[44px] cursor-default bg-[#1d5fd6] pt-[2px] !text-[14.5px] !font-extrabold text-white">
            <span>{pub.venue}</span>
          </GlassButton>
          {pub.award && <span className="award">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 1.6l3.2 6.6 7.2 1-5.2 5.1 1.2 7.2L12 18.1l-6.4 3.4 1.2-7.2L1.6 9.2l7.2-1z" /></svg>
              {pub.award}
            </span>}
        </div>
        <h3>{pub.title}</h3>
        <div className="who">
          {pub.authors.map((name, i) => (
            <span key={name}>{i > 0 && ', '}{name.replace('*', '') === ME ? <b>{name}</b> : name}</span>
          ))}
        </div>
        <div className="links">
          {pub.links.map(([label, href]) => (
            <LinkButton key={label} href={href} className={SMALL}>{icons[label]}{label}</LinkButton>
          ))}
        </div>
      </div>
    </Card>
  )
}

export default function App() {
  return (
    <div className="wrap">
      <aside className="side">
        <Card className="profile">
          <figure className="shot me"><img src="/assets/4ad99913-sm.webp" alt="Daeyeon Kim" /></figure>
          <div className="role">
            <h1 aria-label="Daeyeon Kim"><Dots text="DAEYEON KIM" /></h1>
            <b>Ph.D. Student</b>
            <a href="https://cg.postech.ac.kr/">Computer Graphics Lab, POSTECH</a>
            <div>Advised by <a href="https://www.scho.pe.kr/home">Prof. Sunghyun Cho</a></div>
          </div>
          <Contact />
        </Card>
      </aside>

      <main>
      <Board text="Looking for research internships" />
      <Section title="About">
        <Card className="about">
          I am a Ph.D. student at <a href="https://cg.postech.ac.kr/">POSTECH Computer Graphics Lab</a>, advised by{' '}
          <a href="https://www.scho.pe.kr/home">Prof. Sunghyun Cho</a>. I work on reconstructing and rendering the visual world
          from images and videos, including novel view synthesis, 3D reconstruction, and image restoration.
        </Card>
      </Section>

      <Section title="Publications">
        <div className="stack">{pubs.map((pub, i) => <Publication key={pub.title} pub={pub} figure={FIGURES[i]} />)}</div>
      </Section>

      <Section title="Honors &amp; Awards">
        <div className="stack even">
          <Card>
            <b className="title">Master’s Excellence Scholarship (Science &amp; Engineering)</b>
            <div className="sub">Korea Student Aid Foundation (KOSAF) · 2025</div>
          </Card>
          <Card>
            <b className="title">Undergraduate Outstanding Paper Award</b>
            <div className="sub">KCGS 2024 · “Enhancing a Neural-Network-based ISP Model through Positional Encoding”</div>
          </Card>
        </div>
      </Section>

      <Section title="Education">
        <Card>
          <div className="school"><img src="/assets/postech.webp" alt="" /><div><b>POSTECH</b><small>Pohang University of Science and Technology</small></div></div>
          <ul className="edu">
            <li className="now">Integrated M.S./Ph.D. in Computer Science &amp; Engineering <span>Feb. 2025 – Present</span></li>
            <li>B.S. in Computer Science &amp; Engineering <span>Feb. 2020 – Feb. 2025</span></li>
          </ul>
        </Card>
      </Section>

      <Section title="Certifications">
        <Card><b className="title">Certified Accounting Manager (CAM)</b><div className="sub">Samil PwC · 2023</div></Card>
      </Section>

      <Section title="Military Service">
        <Card>
          <b className="title">Republic of Korea Army</b>
          <div className="sub">Aug. 2022 – Jan. 2024</div>
          <div className="sub">15th Infantry Division Artillery Brigade, Target Acquisition Battery</div>
        </Card>
      </Section>

      <footer>© 2026 Daeyeon Kim · Pohang, Republic of Korea</footer>
      {/* Counts visits, unseen. The numbers and the map are at https://mapmyvisitors.com/web/1caay */}
      <img src="https://mapmyvisitors.com/map.png?cl=7f95bf&w=300&t=tt&d=BW_QpjcESji8rUO0-ZcRh-FjzTvzFh7Luxcc2sjWTus&co=ffffff&cmo=ffcb45&cmn=f59f00&ct=0d2b5d" alt="" aria-hidden width="1" height="1" className="pointer-events-none absolute opacity-0" />
      </main>
    </div>
  )
}
