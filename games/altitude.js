// World units are pixels and seconds. The rabbit's origin is between its feet.
const WIDTH = 400, VIEW = 640, START = 88
const HALF_FOOT = 13, BODY = 48
const GRAVITY = 2 * 135 / (0.425 ** 2)
const JUMP = GRAVITY * 0.425
const BOOST = Math.sqrt(2 * GRAVITY * 245)
const SPEED = 330, ACCEL = 3000, BRAKE = 3900
const STEP = 1 / 120
const generators = new WeakMap()
const motions = new WeakMap()
const wrap = x => (x % WIDTH + WIDTH) % WIDTH
const distance = (x, other) => Math.abs(wrap(x - other + WIDTH / 2) - WIDTH / 2)
const clamp = (value, min, max) => Math.max(min, Math.min(value, max))

function addPlatform(run, gen, x, y, w, kind, star) {
  const platform = { id: gen.id++, x, y, w, kind, star }
  if (kind === 'move') {
    // Even at its largest excursion the main cloud stays inside the jump envelope.
    motions.set(platform, { center: x, phase: 0, speed: (gen.random() < .5 ? -1 : 1) * (1.5 + gen.random()) })
  }
  run.platforms.push(platform)
}

function fill(run, gen) {
  const random = gen.random
  while (gen.y < run.camera + VIEW + 140) {
    const row = ++gen.row
    const difficulty = clamp((row - 3) / 28, 0, 1)
    const w = Math.round(108 - 40 * difficulty)
    const gap = row <= 2 ? 76 : Math.round(78 + 19 * difficulty + random() * 12)
    const offset = row <= 2 ? 100 : Math.round(86 + 18 * difficulty + random() * 14)
    const choice = random()
    const kind = row <= 3 || gen.lastKind !== 'cloud' ? 'cloud'
      : choice < .15 ? 'boost' : choice < .34 + difficulty * .22 ? 'move' : 'cloud'

    // Both directions are considered on the cylinder. At least one fits without
    // clipping an edge, even allowing for the moving cloud's 15 px excursion.
    const dx = random() < .5 ? -offset : offset
    let x = wrap(gen.x + dx), other = wrap(gen.x - dx)
    const border = w / 2 + 5 + (kind === 'move' ? 15 : 0)
    if (x < border || x > WIDTH - border) [x, other] = [other, x]
    gen.y += gap
    gen.x = x
    gen.lastKind = kind
    // The second cloud is directly above spawn. Keep its star out of idle reach.
    addPlatform(run, gen, x, gen.y, w, kind, row === 1 || (row > 2 && random() < .38))

    // Optional, single-use shortcut. The permanent route survives its removal.
    if (row >= 5 && other >= 40 && other <= WIDTH - 40 && random() < .55) {
      addPlatform(run, gen, other, gen.y, 68, 'fragile', true)
    }
  }
}

export function createRun(random = Math.random) {
  const run = {
    x: 200, y: START, vx: 0, vy: JUMP, camera: 0,
    platforms: [], height: 0, stars: 0, over: false
  }
  const gen = { random, id: 0, row: 0, x: run.x, y: START, lastKind: 'cloud' }
  generators.set(run, gen)
  addPlatform(run, gen, run.x, START, 116, 'cloud', false)
  fill(run, gen)
  return run
}

function advance(run, axis, dt, events) {
  const x0 = run.x, y0 = run.y, vx0 = run.vx, vy0 = run.vy
  const delta = (axis === 0 ? BRAKE : ACCEL) * dt
  run.vx += clamp(axis * SPEED - vx0, -delta, delta)
  const dx = (vx0 + run.vx) * dt / 2
  run.x = wrap(x0 + dx)
  run.vy -= GRAVITY * dt
  run.y += (vy0 + run.vy) * dt / 2
  const peak = vy0 > 0 && run.vy <= 0 ? y0 + vy0 ** 2 / (2 * GRAVITY) : run.y

  let landed = null, remaining = 0
  for (const p of run.platforms) {
    const px = p.x
    if (p.kind === 'move') {
      const motion = motions.get(p)
      if (motion) {
        motion.phase += motion.speed * dt
        p.x = motion.center + 15 * Math.sin(motion.phase)
      }
    }
    if (p.star) {
      const starY = p.y + 36
      const sx = Math.max(0, distance(run.x, p.x) - HALF_FOOT)
      const sy = Math.max(0, run.y - starY, starY - run.y - BODY)
      if (sx * sx + sy * sy <= 11 ** 2) {
        p.star = false
        ++run.stars
        events.push({ type: 'star', x: p.x, y: starY })
      }
    }
    if (run.vy >= 0 || y0 < p.y || run.y > p.y + 1e-8 || (landed && landed.y >= p.y)) continue
    // Use the downward crossing time rather than testing a point after landing.
    const t = clamp((vy0 + Math.sqrt(vy0 * vy0 + 2 * GRAVITY * (y0 - p.y))) / GRAVITY, 0, dt)
    const f = t / dt
    if (distance(x0 + dx * f, px + (p.x - px) * f) <= p.w / 2 + HALF_FOOT) {
      landed = p
      remaining = dt - t
    }
  }
  if (landed) {
    const { x, y, kind } = landed
    const launch = kind === 'boost' ? BOOST : JUMP
    run.vy = launch - GRAVITY * remaining
    run.y = y + (launch + run.vy) * remaining / 2
    events.push({ type: 'land', x: run.x, y })
    if (kind === 'boost') events.push({ type: 'boost', x, y })
    if (kind === 'fragile') {
      run.platforms.splice(run.platforms.indexOf(landed), 1)
      events.push({ type: 'break', x, y })
    }
  }

  run.height = Math.max(run.height, Math.floor((peak - START + 1e-7) / 10))
  run.camera = Math.max(run.camera, peak - VIEW * .51)
  if (run.y + BODY < run.camera) {
    run.over = true
    events.push({ type: 'end', x: run.x, y: run.y })
    return
  }
  while (run.platforms.length && run.platforms[0].y < run.camera - BODY) run.platforms.shift()
  fill(run, generators.get(run))
}

export function stepRun(run, axis, dt) {
  const events = []
  if (!Number.isFinite(dt) || dt <= 0 || run.over) return events
  const direction = Number.isFinite(axis) ? clamp(axis, -1, 1) : 0
  while (dt > 1e-12 && !run.over) {
    advance(run, direction, Math.min(STEP, dt), events)
    dt -= STEP
  }
  return events
}
