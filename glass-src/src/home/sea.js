// One whale swims behind the page, with one small boat above it. Its body bends along the path it has just swum.
const canvas = document.getElementById('sea'), ctx = canvas.getContext('2d')
const grid = document.createElement('canvas')
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const STEP = 7, JOINTS = 26
let W = 0, H = 0, L = 0
function fit() {
  const ratio = Math.min(2, devicePixelRatio || 1)
  W = canvas.clientWidth; H = canvas.clientHeight
  canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  {
    grid.width = canvas.width; grid.height = canvas.height
    const g = grid.getContext('2d'); g.scale(ratio, ratio)
    g.fillStyle = '#fff'; g.fillRect(0, 0, W + 1, H + 1); g.fillStyle = '#d0daea'
    for (let y = 7; y < H + 7; y += 14) for (let x = 7; x < W + 7; x += 14) { g.beginPath(); g.arc(x, y, 1.25, 0, 6.2832); g.fill() }
  }
  L = Math.max(230, Math.min(520, W * 0.62, H * 0.62))
}
// It picks a random spot, turns towards it no tighter than a whale can, and picks another before it gets there.
// `trail` is where the nose has been, one entry per pixel swum, newest first.
const whale = { x: 0, y: 0, a: 0, bend: 0, goal: [0, 0], left: 0 }
let trail = []
function wander() {
  let best = null
  for (let k = 0; k < 12 && !best; k++) {
    const g = [W * (0.08 + 0.84 * Math.random()), H * (0.12 + 0.76 * Math.random())]
    if (Math.hypot(g[0] - whale.x, g[1] - whale.y) > Math.min(L, 0.5 * Math.max(W, H))) best = g
  }
  whale.goal = best || [W / 2, H / 2]
  whale.left = L * (1.5 + 2 * Math.random())
}
function swim(px) {
  for (let k = 0; k < px; k++) {
    // heading out of the page: turn back for somewhere near the middle
    const ax = whale.x + Math.cos(whale.a) * 0.3 * L, ay = whale.y + Math.sin(whale.a) * 0.3 * L
    if ((ax < 0 || ax > W || ay < 0 || ay > H) && !whale.home) { whale.home = true; whale.goal = [W * (0.35 + 0.3 * Math.random()), H * (0.35 + 0.3 * Math.random())]; whale.left = 3 * L }
    else if (ax > 0 && ax < W && ay > 0 && ay < H) whale.home = false
    const gx = whale.goal[0] - whale.x, gy = whale.goal[1] - whale.y
    if (--whale.left < 0 || Math.hypot(gx, gy) < 0.4 * L) wander()
    const off = Math.atan2(gy, gx) - whale.a, turn = Math.atan2(Math.sin(off), Math.cos(off))
    const tight = 1 / (0.42 * L), want = Math.max(-tight, Math.min(tight, turn * 1.6 / L))
    whale.bend += (want - whale.bend) / (0.22 * L)
    whale.a += whale.bend
    whale.x += Math.cos(whale.a); whale.y += Math.sin(whale.a)
    trail.unshift([whale.x, whale.y])
  }
  trail.length = Math.min(trail.length, Math.ceil(1.2 * L))
}
function start() {
  whale.x = W * Math.random(); whale.y = H * Math.random(); whale.a = 6.2832 * Math.random()
  wander()
  for (let k = 0; k < 6; k++) swim(Math.ceil(0.5 * L))
}
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

// How deep a dot sits inside the whale (0 outside, 1 on the spine), from its place along and across the body.
function depth(along, across) {
  const s = along / L, v = Math.abs(across), R = 0.105 * L
  let best = 0
  if (s >= 0 && s <= 1) {
    const r = R * (s < 0.24 ? Math.pow(1 - ((0.24 - s) / 0.24) ** 2, 0.55) : 1 - 0.88 * smooth(0.24, 1.02, s))
    if (v < r) best = 1 - (v / r) ** 2 * 0.75
  }
  // tail flukes, swept back with a notch in the middle
  if (s > 0.92) {
    const w = v / (0.15 * L), front = 0.94 + 0.1 * w * w, rear = 1.035 + 0.055 * w - 0.03 * w * w
    if (w < 1 && s > front && s < rear) best = Math.max(best, 0.62)
  }
  // flippers
  const a = along - 0.33 * L, b = v - R * 0.85, c = 0.77, q = 0.64
  const p = a * c + b * q, o = -a * q + b * c
  if (p > 0 && p < 0.21 * L && Math.abs(o) < 0.034 * L * Math.sqrt(Math.sin(Math.PI * Math.min(1, p / (0.21 * L) * 0.93 + 0.07)))) best = Math.max(best, 0.6)
  return best
}
function draw(t) {
  ctx.drawImage(grid, 0, 0, W, H)
  // the spine, nose first
  const gap = 1.12 * L / (JOINTS - 1), raw = []
  for (let k = 0; k < JOINTS; k++) raw.push(trail[Math.min(trail.length - 1, Math.round(k * gap))])
  const spine = raw.map(([x, y], k) => {
    const [ax, ay] = raw[Math.max(0, k - 1)], [bx, by] = raw[Math.min(JOINTS - 1, k + 1)]
    const l = Math.hypot(bx - ax, by - ay) || 1, s = k / (JOINTS - 1)
    const sway = 0.055 * L * s * s * Math.sin(t * 1.5 - s * 3.4)
    return [x - (by - ay) / l * sway, y + (bx - ax) / l * sway]
  })
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (const [x, y] of spine) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  const pad = 0.27 * L, dx = 0.05 * L, dy = 0.075 * L
  const at = (x, y) => {
    let near = 1e9, along = 0, across = 0
    for (let k = 0; k < JOINTS - 1; k++) {
      const [ax, ay] = spine[k], ex = spine[k + 1][0] - ax, ey = spine[k + 1][1] - ay
      const l2 = ex * ex + ey * ey, raw = ((x - ax) * ex + (y - ay) * ey) / l2
      const f = Math.min(1, Math.max(0, raw)), px = x - ax - f * ex, py = y - ay - f * ey, d = px * px + py * py
      if (d < near) {
        near = d
        // past the nose or the tail there is no body to measure against
        if ((k === 0 && raw < 0) || (k === JOINTS - 2 && raw > 1)) { along = -1; across = 1e9 } else { along = (k + f) * gap; across = Math.sqrt(d) }
      }
    }
    return depth(along, across)
  }
  const first = (v) => Math.floor(v / STEP) * STEP
  for (let y = Math.max(0, first(y0 - pad)); y < Math.min(H + STEP, y1 + pad + dy); y += STEP) {
    for (let x = Math.max(0, first(x0 - pad)); x < Math.min(W + STEP, x1 + pad + dx); x += STEP) {
      const body = at(x, y)
      let r = 0
      if (body) { r = 1.5 + 2 * body; ctx.fillStyle = body > 0.8 ? '#47649a' : body > 0.5 ? '#6f88b5' : '#9fb1d0' }
      else if (at(x - dx, y - dy)) { r = 1.7; ctx.fillStyle = '#d0daea' }
      if (r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill() }
    }
  }
  drawBoat()
}
// A small rowing boat on the same water. It drifts about, and rows after the mouse while the mouse is moving.
const boat = { x: 0, y: 0, a: -0.9, v: 0, stroke: 0, goal: null, wait: 0 }
const mouse = { x: 0, y: 0, until: 0 }
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.until = performance.now() + 3000 } }, { passive: true })
function mooring() {
  // the open water under the photo card when there is some, anywhere otherwise
  const card = document.querySelector('.side')?.getBoundingClientRect()
  if (card && card.right < W * 0.4 && H - card.bottom > 90) return [card.left + card.width * (0.15 + 0.7 * Math.random()), card.bottom + 45 + (H - card.bottom - 90) * Math.random()]
  return [W * (0.12 + 0.76 * Math.random()), H * (0.12 + 0.76 * Math.random())]
}
function row(dt) {
  const chase = performance.now() < mouse.until
  if (!boat.goal) boat.goal = mooring()
  const [gx, gy] = chase ? [mouse.x, mouse.y] : boat.goal
  const mx = gx - boat.x, my = gy - boat.y, far = Math.hypot(mx, my), stop = chase ? 46 : 12
  let want = 0
  if (far > stop) {
    const off = Math.atan2(my, mx) - boat.a, turn = Math.atan2(Math.sin(off), Math.cos(off))
    boat.a += turn * Math.min(1, dt * (chase ? 2.6 : 1.1))
    want = (chase ? Math.min(150, 30 + (far - stop) * 0.8) : 22) * Math.max(0.15, Math.cos(turn))
  } else if (!chase && (boat.wait += dt) > 5) { boat.goal = mooring(); boat.wait = 0 }
  boat.v += (want - boat.v) * Math.min(1, dt * 2)
  boat.x += Math.cos(boat.a) * boat.v * dt; boat.y += Math.sin(boat.a) * boat.v * dt
  boat.stroke += dt * (0.8 + Math.min(5, boat.v * 0.07))
}
function drawBoat() {
  const l = W < 620 ? 21 : 26, w = l * 0.42, s = 4, c = Math.cos(boat.a), d = Math.sin(boat.a)
  const reach = l * 1.25, swing = 0.5 * Math.sin(boat.stroke)
  const hull = (u, v) => Math.abs(u / l) ** 2.2 + Math.abs(v / w) ** 2.2
  for (let y = Math.floor((boat.y - reach - 8) / s) * s; y < boat.y + reach + 10; y += s) {
    for (let x = Math.floor((boat.x - reach - 8) / s) * s; x < boat.x + reach + 10; x += s) {
      const ex = x - boat.x, ey = y - boat.y, u = ex * c + ey * d, v = -ex * d + ey * c, h = hull(u, v)
      const sx = ex - 4, sy = ey - 6
      // an oar is a line from the side of the hull, swept forward and back by the stroke
      const out = Math.abs(v) - w * 0.8, oar = out > 0 && out < l * 0.75 && Math.abs(u - out * swing * 1.4) < s * 0.55
      let r = 1.95
      if (h < 1) ctx.fillStyle = Math.hypot(u + l * 0.12, v) < w * 0.42 ? '#0d2b5d' : h > 0.5 ? '#eba91f' : '#ffd978'
      else if (oar) { ctx.fillStyle = '#0d2b5d'; r = 1.5 }
      else if (hull(sx * c + sy * d, -sx * d + sy * c) < 1) { ctx.fillStyle = '#b9c6dc'; r = 1.4 }
      else continue
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill()
    }
  }
}
let last = 0, owed = 0
function loop(now) {
  requestAnimationFrame(loop)
  const dt = now - last
  if (dt < 33) return
  last = now
  owed += Math.min(100, dt) / 1000 * (26 + L * 0.055)
  swim(Math.floor(owed)); owed %= 1
  row(Math.min(100, dt) / 1000)
  draw(now / 1000)
}
new ResizeObserver(() => { fit(); if (trail.length < 1.15 * L) swim(Math.ceil(1.2 * L) - trail.length); draw(still ? 0 : performance.now() / 1000) }).observe(canvas)
fit()
start();
[boat.x, boat.y] = mooring()
if (still) draw(0); else requestAnimationFrame(loop)
