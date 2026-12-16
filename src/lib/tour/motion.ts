import { createIllustrations, lerp, smooth, type Frame } from './illustrations'

interface TourEvents {
  chapter: (index: number) => void
  motion: (paused: boolean) => void
  flight: (shot: number, tracked: number) => void
}

// Only the animation controller owns scroll, layout and canvas state. The page
// receives discrete changes, not a Svelte state update on each frame.
export function mountTour(root: HTMLElement, events: TourEvents, initial: number) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const find = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const chapters = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'))
  const last = chapters.length - 1
  const scenes = Array.from(root.querySelectorAll<HTMLElement>('.scene'))
  const planeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('.plane-hit'))
  const badge = find('#kept'),
    track = find('.scroll-track'),
    pin = find('.viewport'),
    echo = find('#echo'),
    seal = find('.seal')
  const mq = matchMedia('(prefers-reduced-motion: reduce)')
  const frame: Frame = {
    elapsed: 0,
    age: 0,
    paused: mq.matches,
    shot: 0,
    landed: false,
    seen: new Set(),
    destination: [0, 0],
  }
  const canDraw = typeof Path2D !== 'undefined' &&
    Array.from(root.querySelectorAll('canvas')).every(canvas => canvas.getContext('2d'))
  const art = canDraw ? createIllustrations(root, planeButtons, frame) : null
  if (!art) frame.paused = true
  let scene = 0,
    request = 0,
    previous = 0,
    flight = 0,
    pending = false,
    automatic = true,
    hideClick = 0,
    first = true,
    focusPlane = -1,
    blocked = false
  let jump: { a: number; b: number; ms: number; duration: number } | null = null
  const palette = [
    [20, 35, 56],
    [24, 38, 58],
    [28, 44, 66],
    [34, 52, 74],
    [240, 220, 196],
  ]
  const fog = [
    [24, 57, 87],
    [99, 50, 38],
    [120, 61, 39],
    [123, 83, 112],
    [255, 248, 182],
  ]
  const coarse = matchMedia('(pointer:coarse)')
  let stride = 300,
    displayed = 0,
    wanted = 0,
    compact = false,
    sunTime = 0,
    replaying = false
  const clamp = (p: number) => Math.max(0, Math.min(last, p))

  function shade(a: number[], b: number[], q: number, alpha = 1) {
    return `rgba(${a.map((v, i) => Math.round(lerp(v, b[i], q))).join(',')},${alpha})`
  }
  function refreshLayout(recheckFit = false) {
    const old = stride, wasCompact = compact
    // Use the shorter touch dimension so rotation doesn't change the distance of one chapter.
    stride = coarse.matches
      ? Math.round(Math.max(172, Math.min(265, Math.min(screen.width, screen.height) * 0.58)))
      : 300
    // Once a chapter overflows, keep native scrolling even on shorter chapters
    // until the viewport or font metrics change. Scrolling to read must not navigate.
    compact = (!recheckFit && wasCompact) || pin.offsetHeight > innerHeight + 1
    root.classList.toggle('compact', compact)
    track.style.setProperty('--stride', stride + 'px')
    measure()
    if (!first && (wasCompact !== compact || old !== stride)) {
      if (compact && !wasCompact) {
        wanted = jump?.b ?? scene
        jump = null
        redraw()
        const focus = document.activeElement
        if (focus instanceof HTMLElement && pin.contains(focus)) focus.scrollIntoView({ block: 'nearest' })
      } else if (!compact) window.scrollTo({ top: wanted * stride, behavior: 'instant' })
    }
  }
  function resetSky() {
    automatic = !frame.paused
    frame.seen.clear()
    if (frame.paused) frame.seen.add(0)
    frame.shot = 0
    flight = -480
    pending = false
    frame.landed = frame.paused
    find('#live').textContent = ''
    events.flight(0, frame.paused ? 1 : 0)
  }

  function showPlane(index: number, landed: boolean) {
    const button = planeButtons[index]
    const visible = landed && scene === last && unitStep(last) > 0.84
    if (!visible && document.activeElement === button) chapters[scene].focus({ preventScroll: true })
    button.hidden = !visible
  }

  function titleFor(n: number) {
    scene = n
    events.chapter(n)
    badge.classList.remove('catch')
    focusPlane = -1
    if (n !== last) planeButtons.forEach((_, index) => showPlane(index, false))
    if (n === 0 && (first || displayed === 0)) resetSky()
    frame.age = 0
    measure()
    first = false
  }
  function measure() {
    const r = echo.getBoundingClientRect(),
      s = seal.getBoundingClientRect(),
      a = badge.getBoundingClientRect(),
      k = s.width ? s : a
    if (!r.width || !r.height) return
    frame.destination = [
      ((k.x + k.width / 2 - r.x) * 720) / r.width,
      ((k.y + k.height / 2 - r.y) * 576) / r.height,
    ]
  }
  function arrive() {
    frame.landed = true
    frame.seen.add(frame.shot % 3)
    events.flight(frame.shot, frame.seen.size)
    if (!frame.paused) {
      badge.classList.remove('catch')
      void badge.offsetWidth
      badge.classList.add('catch')
    }
    find('#live').textContent =
      `${frame.seen.size} ${frame.seen.size === 1 ? 'application' : 'applications'} tracked in the demo.`
  }
  function launch(byUser = false) {
    if (byUser) automatic = false
    frame.shot++
    flight = 0
    frame.landed = false
    pending = false
    events.flight(frame.shot, 0)
    measure()
    if (frame.paused) {
      arrive()
      art?.toss(0)
    } else start()
  }
  function tap() {
    if (frame.paused || flight > 1970) launch(true)
    else if (flight < 0) flight = 0
    else {
      pending = true
      start()
    }
  }

  // Reveal one side of the new painting at a time. A feathered seam means two fully
  // superimposed characters never compete when the reader stops exactly halfway.
  const edges = scenes.map((el) => getComputedStyle(el).maskImage)
  const dusk = [137, 111, 114]
  const typeColors = {
    ink: [
      [237, 230, 217],
      [36, 48, 70],
    ],
    secondary: [
      [194, 205, 219],
      [64, 59, 64],
    ],
    accent: [
      [243, 181, 135],
      [136, 57, 31],
    ],
    under: [
      [184, 200, 218],
      [83, 72, 75],
    ],
  }
  function compose(a: number, b: number, raw: number) {
    const f = smooth(raw),
      mix = Math.sin(f * Math.PI)
    const n = f >= 0.5 ? b : a
    displayed = lerp(a, b, raw)
    if (first || n !== scene) titleFor(n)
    const day = a === last ? 1 - f : b === last ? f : 0
    let color = shade(palette[a], palette[b], f),
      haze = shade(fog[a], fog[b], f, 0.57)
    // Warm the whole sky continuously. At dusk, black and white both contrast
    // against the same background, so only the ink needs to change polarity.
    if (day > 0 && day < 1) {
      const light = scene === last,
        dark = a === last ? b : a,
        t = light ? day * 2 - 1 : 1 - day * 2
      const strength = smooth(t),
        ink = light ? [0, 0, 0] : [255, 255, 255]
      color = shade(dusk, palette[light ? last : dark], strength)
      haze = shade([201, 136, 106], fog[light ? last : dark], strength, 0.59 * strength * strength)
      for (const [key, colors] of Object.entries(typeColors))
        pin.style.setProperty('--' + key, shade(ink, colors[Number(light)], strength))
    } else for (const key in typeColors) pin.style.removeProperty('--' + key)
    pin.style.setProperty('--gold', String(smooth(2 * day - 1)))
    pin.style.setProperty('--ambient', color)
    pin.style.setProperty('--haze', haze)
    pin.style.setProperty('--progress', String(displayed / last))
    pin.style.setProperty('--handoff', String(mix))
    const left = (b > a ? b : a) % 2 === 1
    const direction = left === (b > a) ? '90deg' : '270deg'
    const sweep = -23 + f * 146
    const spread = 23
    scenes.forEach((el, i) => {
      const w = i === a ? 1 - f : i === b ? f : 0
      el.style.visibility = w > 0 ? 'visible' : 'hidden'
      el.style.opacity = w > 0 ? '1' : '0'
      el.style.setProperty('--weight', String(w))
      if (w === 0) return
      el.style.transform = `scale(${1 + (1 - w) * 0.048})`
      if (w === 1) {
        el.style.maskImage = ''
        el.style.maskComposite = ''
        return
      }
      const from = i === b ? 'black' : 'transparent',
        to = i === b ? 'transparent' : 'black'
      el.style.maskImage = `linear-gradient(${direction},${from} ${sweep - spread}%,${to} ${sweep + spread}%),${edges[i]}`
      el.style.maskComposite = 'intersect'
    })
    echo.style.opacity = String(scene === 0 ? 1 - smooth((unitStep(1) - 0.12) / 0.34) : 0)
    art?.carry(a, b, f)
    if (a === last || b === last)
      scenes[last]
        .querySelectorAll('img')
        .forEach((img) => (img.style.filter = `brightness(${0.68 + 0.32 * day})`))
  }
  function pose(p: number) {
    p = clamp(p)
    const a = Math.min(last - 1, Math.floor(p))
    compose(a, a + 1, p - a)
  }
  // Ambient movement continues when the visitor is reading. The reversible camera blend belongs to the scroll position.
  function drawFrame(ms: number) {
    if (!art) return
    frame.elapsed += ms
    frame.age += ms
    if (scene === 0) {
      flight += ms
      if (!frame.landed && (flight >= 1970 || frame.paused)) arrive()
      if ((flight >= 2240 && pending) || (automatic && frame.shot < 2 && flight > 3030)) launch()
      art.toss(Math.max(0, flight))
    }
    if (scene === 1 || scenes[1].style.visibility === 'visible')
      art.deskScene(frame.paused ? 5000 : Math.max(frame.age, 1200))
    if (scene === 2 || scenes[2].style.visibility === 'visible')
      art.feather(frame.paused ? 5000 : Math.max(frame.age, 1150 * unitStep(2)))
    if (scene === 3 || scenes[3].style.visibility === 'visible')
      art.birdScene(frame.paused ? 5000 : Math.max(frame.age, 1800 * unitStep(3)))
    if (scene === last || scenes[last].style.visibility === 'visible') {
      // The window turns into the rising sun. Reversing the camera lowers it again without a cut.
      const amount = unitStep(last)
      if (frame.paused) sunTime = amount * 3600
      else if (replaying && amount === 1) sunTime = Math.min(4200, sunTime + ms)
      else {
        replaying = false
        sunTime = amount * 3600
      }
      art.sunrise(sunTime, focusPlane, showPlane)
    } else {
      sunTime = 0
      replaying = false
    }
  }
  function unitStep(i: number) {
    return Number(scenes[i].style.getPropertyValue('--weight')) || 0
  }
  function redraw() {
    pose(!art || (frame.paused && mq.matches) ? Math.round(wanted) : wanted)
    drawFrame(0)
  }
  function advance(ms: number) {
    if (jump) {
      jump.ms += ms
      const f = smooth(jump.ms / jump.duration)
      compose(jump.a, jump.b, f)
      if (f === 1) jump = null
    } else if (Math.abs(wanted - displayed) > 0.00001) {
      const gap = wanted - displayed
      // Preserve precise touch and trackpad movement. Soften a large wheel step only.
      const next =
        coarse.matches || Math.abs(gap) < 0.035 ? wanted : displayed + gap * (1 - Math.exp(-ms / 38))
      pose(next)
    }
    drawFrame(ms)
  }
  function tick(time: number) {
    request = 0
    if (document.hidden || blocked || frame.paused) return
    const dt = time - previous
    if (dt > 14) {
      previous = time
      advance(Math.min(68, dt))
    }
    start()
  }
  function start() {
    if (!request && !frame.paused && !document.hidden && !blocked) request = requestAnimationFrame(tick)
  }
  // No settling timer or CSS snap. While pinned, scrolling interrupts a jump.
  function readScroll() {
    if (blocked || compact) return
    const target = clamp(window.scrollY / stride)
    if (jump && Math.abs(target - jump.b) * stride < 0.5) return
    jump = null
    wanted = target
    if (frame.paused) redraw()
    else start()
  }
  function selectChapter(n: number, reset = false) {
    if (n < 0 || n > last || blocked) return
    const old = scene
    wanted = n
    const y = n * stride
    if (!compact && Math.abs(scrollY - y) > 0.5) window.scrollTo({ top: y, behavior: 'instant' })
    if (frame.paused || first || (compact && !reset)) {
      const navigate = compact && !first && n !== old
      jump = null
      if (reset && scene === n) titleFor(n)
      pose(n)
      drawFrame(0)
      if (navigate) {
        const title = find('#title')
        title.focus({ preventScroll: true })
        title.scrollIntoView({ block: 'start' })
      }
      return
    }
    if (reset && scene === n) {
      jump = null
      sunTime = 0
      replaying = n === last
      if (n === 0) resetSky()
      titleFor(n)
      pose(n)
      drawFrame(0)
    } else if (Math.abs(displayed - old) > 0.002 && Math.abs(displayed - n) <= 1.01) {
      jump = null
    } else if (n !== old) {
      jump = { a: old, b: n, ms: 0, duration: n === last ? 930 : 690 }
    } else jump = null
    start()
  }

  function setMotion(stop: boolean) {
    frame.paused = stop || !art
    events.motion(frame.paused)
    if (frame.paused) {
      cancelAnimationFrame(request)
      request = 0
      jump = null
      pending = false
      automatic = false
      flight = 2999
      redraw()
    } else {
      if (scene === 0) {
        automatic = true
        frame.shot = -1
        frame.seen.clear()
        launch()
      }
      start()
    }
  }
  function suspend(open: boolean) {
    blocked = open
    if (open) {
      cancelAnimationFrame(request)
      request = 0
    } else {
      previous = performance.now()
      readScroll()
      // A jump already scrolled to its destination. readScroll leaves it alone,
      // but opening the dialog cancelled its scheduled animation frame.
      start()
    }
  }
  // Keep normal vertical panning, mouse wheels and the browser's scrollbar. Keyboard navigation is supplementary.
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        blocked ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof Element && e.target.matches('input,textarea,select,[contenteditable]'))
      )
        return
      const key = e.key,
        keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']
      if (!keys.includes(key) || (compact && key !== 'ArrowLeft' && key !== 'ArrowRight')) return
      e.preventDefault()
      const base = jump ? jump.b : !art || (frame.paused && mq.matches) ? scene : wanted
      const back = ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(key)
      const n = key === 'Home' ? 0 : key === 'End' ? last : back ? Math.ceil(base) - 1 : Math.floor(base) + 1
      selectChapter(n)
      if (!compact && chapters.some((el) => el === e.target) && chapters[n]) chapters[n].focus({ preventScroll: true })
    },
    { signal },
  )

  const surface = find('main')
  let touch: PointerEvent | null = null
  surface.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse' && e.isPrimary) touch = e
    },
    { signal },
  )
  surface.addEventListener('pointercancel', () => (touch = null), { signal })
  surface.addEventListener(
    'pointerup',
    (e) => {
      if (!touch || touch.pointerId !== e.pointerId) return
      const dx = e.clientX - touch.clientX,
        dy = e.clientY - touch.clientY
      touch = null
      if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        hideClick = performance.now() + 450
        selectChapter(scene - Math.sign(dx))
      }
    },
    { signal },
  )
  surface.addEventListener(
    'click',
    (e) => {
      if (e.detail && performance.now() < hideClick) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    { signal, capture: true },
  )
  planeButtons.forEach((button, index) => {
    const highlight = () => {
        focusPlane = index
      },
      reset = () => {
        focusPlane = -1
      }
    button.addEventListener('focus', highlight, { signal })
    button.addEventListener('pointerenter', highlight, { signal })
    button.addEventListener('blur', reset, { signal })
    button.addEventListener('pointerleave', reset, { signal })
  })
  // With motion reduced there is no next frame to pick up a late image.
  find('#hole').addEventListener('load', () => {
    if (frame.paused && scene === 0) art?.toss(Math.max(0, flight))
  }, { once: true, signal })
  window.addEventListener('scroll', readScroll, { passive: true, signal })
  window.addEventListener('resize', () => refreshLayout(true), { signal })
  window.addEventListener('pageshow', readScroll, { signal })
  mq.addEventListener('change', (e) => setMotion(e.matches), { signal })
  document.addEventListener('visibilitychange', start, { signal })
  const observer = new ResizeObserver(() => refreshLayout())
  observer.observe(pin)
  observer.observe(find('.artbox'))
  refreshLayout()
  // The first layout starts font loading. A fallback font can wrap the header
  // onto a second line and temporarily make a small phone appear too short.
  document.fonts.ready.then(() => {
    if (!signal.aborted) refreshLayout(true)
  })
  selectChapter(initial)
  setMotion(mq.matches)
  return {
    canDraw,
    select: (index: number) => selectChapter(index, scene === index),
    tap,
    suspend,
    toggle: () => setMotion(!frame.paused),
    destroy() {
      lifetime.abort()
      observer.disconnect()
      cancelAnimationFrame(request)
    },
  }
}