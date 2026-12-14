// All animation coordinates are in a 720 × 576 design space. The canvas backing
// buffers are twice that size, independent of the responsive layout.
type Canvas = CanvasRenderingContext2D
type Point = [number, number]
export interface Frame {
  elapsed: number
  paused: boolean
  shot: number
  seen: Set<number>
  landed: boolean
  age: number
  destination: Point
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const u = (a: number) => Math.min(1, Math.max(0, a))
export const smooth = (t: number) => u(t) ** 2 * (3 - 2 * u(t))
const pi = Math.PI,
  rad = (d: number) => (d * pi) / 180
function path(c: Canvas, points: Point[], color: string | CanvasGradient) {
  c.beginPath()
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function line(c: Canvas, x: number, y: number, X: number, Y: number, color: string | CanvasGradient, w = 1) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(X, Y)
  c.stroke()
}
function orb(c: Canvas, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, Math.max(0.01, r), 0, pi * 2)
  c.fill()
}
function halo(c: Canvas, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${rgb},${a})`)
  g.addColorStop(0.55, `rgba(${rgb},${a * 0.31})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  orb(c, x, y, r, g)
}
function point(x: number, y: number, a: number, r: number): Point {
  return [x + Math.cos(rad(a)) * r, y + Math.sin(rad(a)) * r]
}
function plane(c: Canvas, x: number, y: number, angle: number, size: number, lit = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(rad(angle))
  c.scale(size, size)
  if (lit) halo(c, 0, 0, 61, '255,193,109', lit * 0.64)
  path(
    c,
    [
      [-32, -16],
      [35, 0],
      [-7, 4],
    ],
    '#fff4ce',
  )
  path(
    c,
    [
      [-7, 4],
      [35, 0],
      [-14, 15],
    ],
    '#ae7042',
  )
  path(
    c,
    [
      [-14, 15],
      [-4, 8],
      [35, 0],
    ],
    '#885134',
  )
  path(
    c,
    [
      [-17, 23],
      [-4, 8],
      [35, 0],
    ],
    '#f9c78c',
  )
  path(
    c,
    [
      [-17, 23],
      [-5, 4],
      [35, 0],
    ],
    '#ffdfac',
  )
  line(c, -4, 4, 34, 0.1, '#fff9e1', 1)
  c.restore()
}
function link(c: Canvas, x: number, y: number, endX: number, endY: number, r1: number, r2: number) {
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(endY - y, endX - x))
  const w = Math.hypot(endX - x, endY - y)
  const g = c.createLinearGradient(0, -r1, 0, r1)
  g.addColorStop(0, '#b67854')
  g.addColorStop(0.09, '#372533')
  g.addColorStop(0.23, '#192338')
  g.addColorStop(0.6, '#0b1a2c')
  g.addColorStop(0.95, '#05101e')
  g.addColorStop(1, '#193854')
  c.fillStyle = g
  c.beginPath()
  c.moveTo(-4, -r1)
  c.lineTo(w, -r2)
  c.quadraticCurveTo(w + 6, 0, w, r2)
  c.lineTo(-6, r1)
  c.quadraticCurveTo(-13, 0, -4, -r1)
  c.fill()
  line(c, 1, -r1 + 0.5, w, -r2 + 0.4, '#c38e5d', 1)
  line(c, 1, r1, w, r2, '#030811', 1.7)
  c.restore()
}
function wind(c: Canvas, t: number): Point {
  const draw = smooth(t / 320),
    toss = smooth((t - 312) / 215),
    lower = smooth((t - 608) / 660),
    catching = smooth((t - 1920) / 340)
  const a = 60 - 49 * draw - 26 * toss + 85 * lower - 10 * catching,
    b = -27 - 70 * draw + 52 * toss + 112 * lower - 94 * catching
  const [ex, ey] = point(482, 380, a, 38),
    [wx, wy] = point(ex, ey, b, 34),
    [hx, hy] = point(wx, wy, b, 8)
  link(c, 482, 380, ex, ey, 9.6, 8)
  link(c, ex, ey, wx, wy, 8.6, 6.2)
  c.save()
  c.translate(wx, wy)
  c.rotate(rad(b))
  path(
    c,
    [
      [0, -5],
      [5, -4],
      [10, -6],
      [13, -5],
      [15, -3],
      [12, 1],
      [10, 3],
      [6, 4],
      [1, 3],
    ],
    '#5a3128',
  )
  line(c, 0, -4, 12, -5, '#eca171', 1.8)
  line(c, 5, -2, 14, -3, '#af624b', 1.7)
  if (t >= 465 && t < 915) {
    line(c, 10, -3, 18, -3, '#bb7a5c', 1.7)
    line(c, 12, 0, 16, 1, '#9d5644', 1.6)
  }
  line(c, 0, -5.5, 0, 6, '#050f22', 2.7)
  c.restore()
  return [hx + 9, hy - 10]
}
function bez(a: number[], b: number[], c: number[], d: number[], t: number): Point {
  const axis = (i: number) =>
    (1 - t) ** 3 * a[i] + 3 * (1 - t) ** 2 * t * b[i] + 3 * (1 - t) * t * t * c[i] + t ** 3 * d[i]
  return [axis(0), axis(1)]
}
function trail(c: Canvas, fn: (t: number) => Point, t: number, from: number, alpha: number) {
  if (t < 0.01) return
  c.save()
  c.lineWidth = 2
  c.lineCap = 'round'
  for (let k = 0; k < 28; k++) {
    const f = k / 28,
      j = lerp(Math.max(0, t - from), t, f)
    const b = lerp(Math.max(0, t - from), t, (k + 1) / 28)
    const a = fn(j),
      z = fn(b)
    line(c, ...a, ...z, `rgba(255,222,164,${f * alpha})`, 0.7 + f * 1.5)
  }
  c.restore()
}
function ripples(c: Canvas, t: number, a: number) {
  for (let i = 0; i < 3; i++) {
    const f = (t / 4130 + i / 3) % 1
    c.beginPath()
    c.ellipse(465, 549, 12 + f * 119, 1.9 + f * 18.3, 0, 0, 2 * pi)
    c.strokeStyle = `rgba(255,224,160,${a * Math.sin(f * pi) * 0.51})`
    c.lineWidth = 1.16
    c.stroke()
  }
}

export function createIllustrations(root: HTMLElement, planeButtons: HTMLButtonElement[], frame: Frame) {
  const ctx = (id: string) => {
    const c = root.querySelector<HTMLCanvasElement>('#' + id)!.getContext('2d')!
    c.scale(2, 2)
    return c
  }
  const hole = root.querySelector<HTMLImageElement>('#hole')!
  const sheet = root.querySelector<HTMLElement>('.sheet-plane')!
  const lamp = root.querySelector<HTMLElement>('.lamp')!
  const bridge = ctx('passage')
  const storm = ctx('storm'),
    echo = ctx('echo'),
    desk = ctx('desk'),
    sky = ctx('birds'),
    dawn = ctx('sunlight'),
    glint = ctx('glint')
  const targets = [
      [487, 171, 99],
      [224, 215, 40],
      [321, 106, 30],
    ],
    destinations = [
      [551, 170],
      [209, 140],
      [332, 92],
    ]
  let seed = 778
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const rain = Array.from({ length: 116 }, () => [
    random() * 920,
    random() * 710,
    0.18 + random() * 0.31,
    8 + random() * 26,
    0.045 + random() * 0.18,
  ])
  const flecks = Array.from({ length: 78 }, () => [random(), random(), random(), random()])
  function portal(
    c: Canvas,
    x: number,
    y: number,
    r: number,
    a: number,
    hit: number,
    t: number,
    main = false,
  ) {
    if (a < 0.02) return
    c.save()
    c.globalAlpha = a
    const k = r * (1 + 0.012 * Math.sin(t / 700) + 0.06 * Math.sin(hit * pi * 2))
    if (!main && hole.complete && hole.naturalWidth)
      c.drawImage(hole, x - k * 1.54, y - k * 1.54, k * 3.08, k * 3.08)
    c.globalAlpha = a * (0.25 + 0.15 * Math.cos(t / 660) + 0.51 * Math.sin(hit * pi))
    c.shadowColor = '#ffa877'
    c.shadowBlur = 32
    c.beginPath()
    c.arc(x, y, k + 2, 0, pi * 2)
    c.lineWidth = 2.9
    c.strokeStyle = '#ffe5b1'
    c.stroke()
    c.shadowBlur = 0
    if (hit > 0 && hit < 1) {
      c.globalAlpha = a * (1 - hit)
      c.strokeStyle = '#ffd7a7'
      c.lineWidth = 1.7
      c.beginPath()
      c.arc(x, y, r * (1 + hit * 0.43), 0, pi * 2)
      c.stroke()
    }
    for (let j = 0; j < 17; j++) {
      const angle = t * 0.00049 + (j * 2 * pi) / 17 + 0.17 * Math.sin(j)
      const dist = r * (1.05 + (0.26 * ((j * 13) % 17)) / 17)
      c.globalAlpha = a * (0.4 + 0.35 * Math.sin(t / 590 + j))
      orb(c, x + dist * Math.cos(angle), y + dist * Math.sin(angle), j % 4 ? 1 : 1.85, '#ffdaa4')
    }
    c.restore()
  }
  function toss(t: number) {
    const { elapsed, paused, shot, seen, landed, age, destination } = frame
    const c = storm,
      c2 = echo
    c.clearRect(0, 0, 720, 576)
    c2.clearRect(0, 0, 720, 576)
    const i = shot % 3,
      hit = smooth((t - 1540) / 600),
      [X, Y, R] = targets[i]
    targets.forEach(([x, y, r], j) => {
      const active = i === j && t < 2250
      let a = active ? 1 : 0.52 + 0.12 * Math.sin(elapsed / 1900 + j * 3)
      if (j && !paused && !active && !seen.has(j)) a *= smooth((age - j * 440) / 790)
      portal(c, x, y, r, j === 0 ? 1 : a, active ? hit : 0, elapsed, j === 0)
    })
    for (const [j, [x, y]] of [
      [284, 443],
      [402, 436],
      [627, 447],
    ].entries()) {
      if (!seen.has(j) && !paused) continue
      const f = j === i && landed ? smooth((t - 1965) / 350) : 1
      halo(c, x, y, 26, '255,166,54', 0.55 * f)
      c.fillStyle = `rgba(255,234,158,${f})`
      c.fillRect(x - 2.5, y - 4, 5, 8)
    }
    if (!paused) {
      for (const [x, y, v, h, a] of rain) {
        const b = ((y + elapsed * v) % 705) - 60,
          q = x - b * 0.164
        if (b > 540 || targets.some(([x0, y0, r]) => Math.hypot(q - x0, b - y0) < r + 3)) continue
        line(c, q, b, q - h * 0.17, b + h, `rgba(196,228,255,${a})`, 0.91)
      }
      ripples(c, elapsed, 0.77)
    }
    const grip = wind(c, paused ? 0 : t),
      p = u((t - 460) / 1260)
    const head = [554, 328]
    const to = [X, Y],
      through = [i === 0 ? 657 : 690, i === 0 ? 279 : 155],
      turn = i === 0 ? [571, 91] : i === 1 ? [218, -57] : [528, 4]
    const arc = (f: number) => bez(head, through, turn, to, f)
    const pos = arc(p),
      n = arc(p + 0.002)
    if (t <= 460) plane(c, grip[0], grip[1], -19 - 20 * smooth(t / 360), 0.72, 0.32)
    else if (p < 1) {
      trail(c, arc, p, 0.36, 0.73 * (1 - smooth((p - 0.72) / 0.28)))
      plane(
        c,
        ...pos,
        (Math.atan2(n[1] - pos[1], n[0] - pos[0]) * 180) / pi,
        (0.74 + 0.18 * Math.sin(pi * p)) * (1 - smooth((p - 0.66) / 0.34)),
        1,
      )
    }
    if (t > 1850) {
      const a = smooth((t - 1850) / 400)
      plane(c, ...grip, -19, 0.72 * a, 0.24 * a)
    }
    if (paused) {
      plane(c, 511, 193, -40, 0.84, 0.5)
      return
    }
    const f = u((t - 575) / 1450)
    if (f > 0 && f < 1) {
      const end = destination
      const copy = (q: number) => bez(arc(0.095), [548, 287], [109, 275], end, q)
      const at = copy(f),
        toward = copy(f + 0.003)
      trail(c2, copy, f, 0.45, 0.52 * (1 - smooth((f - 0.82) / 0.18)))
      const scale = (1 - smooth((f - 0.81) / 0.19)) * (0.42 + 0.2 * Math.sin(f * pi))
      plane(c2, ...at, (Math.atan2(toward[1] - at[1], toward[0] - at[0]) * 180) / pi, scale, 1)
      for (let j = 0; j < 17; j++) {
        const q = f - j * 0.012
        if (q <= 0) continue
        const [x, y] = copy(q)
        orb(
          c2,
          x + Math.cos(q * 6 + j) * j * 1.16,
          y + Math.sin(q * 8 + j * 2) * j * 0.76,
          1.6 * (1 - j / 19) * (1 - smooth((f - 0.83) / 0.17)),
          '#ffd48d',
        )
      }
    }
  }
  // Trace the painted glass in room.webp coordinates. The bottom panes exclude
  // the window handle and the lamp, which sit in front of the rain.
  const glass = new Path2D(
    [
      'M252 12 L402 41 L402 233 L252 228 Z',
      'M449 51 L561 73 L561 241 L449 234 Z',
      'M253 257 L402 262 L402 440 L388 441 L388 380 L274 380 L274 453 L253 454 Z',
      'M457 264 L561 268 L561 423 L451 434 L451 282 L457 277 Z',
    ].join(' '),
  )
  function deskScene(t: number) {
    const { elapsed, paused } = frame
    const c = desk
    c.clearRect(0, 0, 720, 576)
    halo(c, 251, 321, 161, '255,181,77', 0.16 + smooth(t / 1250) * 0.21 + 0.055 * Math.sin(elapsed / 687))
    if (paused) return
    c.save()
    c.scale(720 / 960, 576 / 768)
    c.clip(glass)
    for (const [x, y, speed, length, alpha] of rain) {
      const xx = 248 + (x % 320),
        yy = ((y + elapsed * speed * 0.23) % 492) - 24
      line(c, xx, yy, xx - 1.6, yy + length * 0.59, `rgba(181,218,244,${alpha + 0.065})`, 1.25)
    }
    c.restore()
  }
  function feather(t: number) {
    const { elapsed, paused } = frame
    const f = smooth(t / 990),
      h = paused ? 0 : Math.cos(elapsed / 1100) * 4
    sheet.style.transform = `translate(${(1 - f) * -44}%,${-68 * (1 - f) + h}%) rotate(${(1 - f) * -22 + h * 0.45}deg)`
    lamp.style.opacity = String(paused ? 0.5 : 0.59 + Math.sin(elapsed / 1161) * 0.29)
  }
  function birdScene(t: number) {
    const { elapsed, paused } = frame
    const c = sky
    c.clearRect(0, 0, 720, 576)
    const f = smooth(t / 1900)
    halo(c, 445, 465, 96, '255,162,67', 0.5 - 0.22 * f)
    for (let i = 0; i < 8; i++) {
      const [a, b, z, n] = flecks[i]
      const x = 178 + 245 * a + (paused ? 3 : (elapsed / 79 + 40) % 520) - 107
      const y = 74 + b * 88 + 13 * Math.sin(elapsed / 3100 + n * 3) - f * 9
      c.save()
      c.translate(x, y)
      c.scale(0.77 + z * 0.55, 0.77 + z * 0.55)
      c.rotate(n * 0.64 - 0.32)
      const h = paused ? 5 : Math.cos(elapsed / 228 + a * 8) * 3.5 + 2.5
      c.strokeStyle = '#122341'
      c.lineWidth = 1.85
      c.beginPath()
      c.moveTo(-9, -h)
      c.quadraticCurveTo(-3, -h - 2, 0, 1)
      c.quadraticCurveTo(5, -h - 3, 10, -h)
      c.stroke()
      c.restore()
    }
    if (!paused) {
      const x = 445,
        y = 466
      for (let i = 0; i < 3; i++) {
        const n = (elapsed / 4700 + i / 3) % 1
        c.strokeStyle = `rgba(255,213,140,${0.35 * (1 - n)})`
        c.lineWidth = 1.1
        c.beginPath()
        c.arc(x, y, 25 + 58 * n, 0, 2 * pi)
        c.stroke()
      }
    }
  }
  function sunrise(t: number, focusPlane: number, showPlane: (index: number, landed: boolean) => void) {
    const { elapsed, paused } = frame
    const c = dawn,
      g = glint
    c.clearRect(0, 0, 720, 576)
    g.clearRect(0, 0, 720, 576)
    const f = smooth(t / 2600),
      x = 443,
      y = 408 - 161 * f,
      r = 72 + 8 * f
    halo(c, x, y, 266, '255,250,168', 0.89)
    c.save()
    c.translate(x, y)
    c.rotate(elapsed / 44000)
    for (let j = 0; j < 22; j++) {
      c.rotate((2 * pi) / 22)
      const l = 140 + 86 * Math.sin(j * 43)
      path(
        c,
        [
          [0, -27],
          [l + 106, -18],
          [l + 106, 13],
          [0, 0],
        ],
        `rgba(255,253,219,${0.032 + 0.038 * (1 + Math.sin(j * 456))})`,
      )
    }
    c.restore()
    orb(c, x, y, r, '#fffee4')
    if (f < 0.78) orb(c, x, y, r * (1 - smooth(f / 0.78)), `rgba(20,26,45,${1 - smooth((f - 0.34) / 0.4)})`)
    halo(g, 437, 401, 191, '255,207,113', 0.33 * (1 - f) + 0.075)
    if (!paused) ripples(g, elapsed, 0.61)
    for (let i = 0; i < 3; i++) {
      const u1 = paused ? 1 : 1 - (1 - u((t - 620 - i * 224) / 2270)) ** 3
      const end = destinations[i],
        point = (t: number) => bez([180 + 21 * i, 452], [87 + i * 10, 330], [142 + i * 145, 186], end, t)
      const pos = point(u1),
        swing = paused ? 0 : Math.sin(elapsed / 1190 + i * 1.57)
      c.save()
      c.translate(pos[0] + swing * 5, pos[1] + swing * 6)
      c.rotate(rad(-36 + u1 * 12 + swing * 3))
      const z = (0.96 - i * 0.078) * (0.38 + 0.62 * u1) * (focusPlane === i ? 1.21 : 1)
      c.scale(z, z)
      c.shadowColor = '#9b412895'
      c.shadowBlur = 8
      path(
        c,
        [
          [-38, -13],
          [38, 0],
          [-10, 4],
        ],
        '#fffdf1',
      )
      path(
        c,
        [
          [-10, 4],
          [38, 0],
          [-14, 18],
        ],
        '#a54d35',
      )
      path(
        c,
        [
          [-17, 25],
          [-5, 5],
          [38, 0],
        ],
        '#fff5da',
      )
      line(c, -17, 25, 38, 0, '#ad5d39', 1.75)
      line(c, -38, -13, 38, 0, '#ad5832', 1.65)
      line(c, -38, -13, -10, 4, '#b55d3b', 1.3)
      c.restore()
      const hit = planeButtons[i]
      hit.style.left = end[0] / 7.2 + '%'
      hit.style.top = end[1] / 5.76 + '%'
      showPlane(i, u1 >= 0.97)
      if (u1 > 0 && u1 < 0.96) trail(c, point, u1, 0.39, 0.45 * (1 - u1))
    }
  }
  // One moving fold, painted above both plates, keeps a point of focus through the close-ups.
  function carry(a: number, b: number, f: number) {
    const { paused } = frame
    const c = bridge
    c.clearRect(0, 0, 720, 576)
    if (paused || f < 0.015 || f > 0.985 || a === b || Math.abs(a - b) > 1) return
    const k = Math.min(a, b),
      t = a < b ? f : 1 - f,
      light = Math.sin(pi * t)
    if (k === 3) {
      halo(c, 443, 390 - t * 110, light * 237, '255,220,143', 0.29 * light)
      return
    }
    const route = [
      [
        [486, 171],
        [632, 231],
        [220, 317],
        [372, 388],
      ],
      [
        [372, 388],
        [300, 358],
        [488, 293],
        [392, 193],
      ],
      [
        [392, 193],
        [329, 42],
        [603, 85],
        [436, 453],
      ],
    ][k]
    const lane = (q: number) => bez(route[0], route[1], route[2], route[3], q),
      [x, y] = lane(t),
      [xx, yy] = lane(t + 0.006)
    c.save()
    c.globalAlpha = light
    halo(c, x, y, 90, '255,196,111', light * 0.28)
    trail(c, lane, t, 0.31, 0.76)
    plane(c, x, y, (Math.atan2(yy - y, xx - x) * 180) / pi, 0.55 + 0.28 * light, 0.9)
    c.restore()
  }
  return { toss, deskScene, feather, birdScene, sunrise, carry }
}