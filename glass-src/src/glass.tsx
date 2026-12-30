import type { ReactNode } from 'react'

import { GlassCard, type GlassOptics } from '@/components/liquid-glass'

import { OwnLight } from './Light'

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
