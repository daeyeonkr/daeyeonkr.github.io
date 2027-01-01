// A dot-matrix sign: the words run from right to left one lamp at a time, with a small whale between rounds.
import { FONT } from './Dots'

const WHALE = ['..........#.#', '...........#.', '..#####....#.', '.#######..##.', '##.#########.', '###########..', '.#########...']
const GAP = 7

const lamp = (x: number, y: number) => `M${x + 0.1} ${y + 0.5}a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0`

export function Board({ text }: { text: string }) {
  let x = 0, words = '', whale = ''
  for (const ch of text.toUpperCase()) {
    const wide = ch === ' ' ? 2 : 5
    for (let i = 0; i < 35; i++) if (FONT[ch]?.[i] === '1') words += lamp(x + (i % 5), Math.floor(i / 5))
    x += wide + 1
  }
  const end = x - 1
  x = end + GAP
  WHALE.forEach((row, y) => [...row].forEach((c, i) => { if (c === '#') whale += lamp(x + i, y) }))
  const cols = x + WHALE[0].length + GAP
  // data-glass-skip: the sign floats over the glass cards, so they must not show it as their background
  return (
    <div className="board" data-glass-skip="" role="img" aria-label={text} style={{ '--cols': cols, '--words': end } as React.CSSProperties}>
      <div className="run" style={{ animationTimingFunction: `steps(${cols})`, animationDuration: `${cols / 18}s` }}>
        {[0, 1, 2].map((k) => (
          <svg key={k} viewBox={`0 0 ${cols} 7`} aria-hidden>
            <path d={words} />
            <path d={whale} className="whale" />
          </svg>
        ))}
      </div>
    </div>
  )
}
