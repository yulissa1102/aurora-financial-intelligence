import { regionalMoves } from '../finance/regions'
import { optics } from './optics'
import { capture } from './capture'
import { galaxy } from './galaxy'
import { paint } from '../data/climate'
import * as T from 'three'
import { get, set, controls, aim, notify } from '../store'
import { cities } from '../data/markets'
import areas from '../data/areas.json'
import { network, streams, onGlobe, points, rad, sky } from './network'
import {
  deepSpaceVertex,
  deepSpaceFragment,
  surfaceVertex,
  surfaceFragment,
  haloVertex,
  haloFragment,
} from './shaders'
const clamp = T.MathUtils.clamp
const ease = (x: number) => {
  x = clamp(x, 0, 1)
  return x * x * (3 - 2 * x)
}
const wrap = (x: number) => (((x % 360) + 540) % 360) - 180
const uniforms = (names: string[]) => Object.fromEntries(names.map((n) => [n, { value: 0 }]))
export function start(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  })
  if (!gl) {
    set({ ready: true, intro: false, webgl: false })
    return
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  })
  const lens = optics(renderer)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.02, 45)
  const earth = new T.Group()
  camera.position.z = 5
  scene.add(earth)
  const u: Record<string, T.IUniform> = {
    ...uniforms([
      'time',
      'beat',
      'shock',
      'stress',
      'borders',
      'intro',
      'scale',
      'dim',
      'detail',
      'focusCity',
      'focusPeer',
    ]),
    origin: { value: points[0] },
    cityNormal: { value: points[2].clone() },
    peerNormal: { value: points[2].clone() },
    tint: { value: new T.Vector3(0.18, 0.52, 1) },
  }
  const palette = new T.DataTexture(new Uint8Array(1024), 256, 1)
  u.palette = { value: palette }
  const loader = new T.TextureLoader()
  const atlas = document.createElement('canvas'),
    ctx = atlas.getContext('2d', { willReadFrequently: true })!
  atlas.width = 4096
  atlas.height = 2048
  const small = innerWidth < 760 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192
  let disposed = false,
    ready = false
  const assets = [
    ['day', 'day.jpg'],
    ['night', small ? 'small.jpg' : 'night.jpg'],
    ['clouds', 'veil.jpg'],
    ['areas', 'areas.png'],
  ]
  Promise.all(
    assets.map(async ([k, path]) => {
      const tex = await loader.loadAsync('/maps/' + path)
      if (disposed) {
        tex.dispose()
        return
      }
      tex.wrapS = T.RepeatWrapping
      if (k === 'areas') {
        tex.magFilter = tex.minFilter = T.NearestFilter
        tex.generateMipmaps = false
        ctx.drawImage(tex.image, 0, 0)
      } else tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      u[k] = { value: tex }
    }),
  )
    .then(() => {
      ready = true
    })
    .catch(() => {
      set({ ready: true, intro: false, webgl: false })
      notify('Map files unavailable. Check the local installation.')
    })
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: deepSpaceVertex,
      fragmentShader: deepSpaceFragment,
      depthWrite: false,
      depthTest: false,
    }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -10
  scene.add(backdrop)
  const ground = new T.Mesh(
    new T.SphereGeometry(1, 192, 128).rotateY(-Math.PI / 2),
    new T.ShaderMaterial({ uniforms: u, vertexShader: surfaceVertex, fragmentShader: surfaceFragment }),
  )
  const halo = new T.Mesh(
    new T.SphereGeometry(1.28, 164, 96),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: haloVertex,
      fragmentShader: haloFragment,
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: T.AdditiveBlending,
    }),
  )
  earth.add(ground, halo)
  let mix = 0,
    gal: ReturnType<typeof galaxy> | undefined
  const stars = sky(u.time, u.scale),
    routes = network(earth, u.time, u.intro)
  scene.add(stars)
  const pulse = streams(earth, u.time, u.intro, u.scale)
  let tier = 2
  const draw = () => lens.draw(scene, camera, tier, mix)
  let w = 0,
    h = 0,
    quality = '',
    dpr = 1,
    zoom = 1,
    yaw = 116,
    pitch = 14,
    ty = 116,
    tp = 14,
    tz = 1,
    vy = 0,
    vp = 0,
    prevAim = get().aim,
    hold = 0
  const pointers = new Map<number, [number, number]>()
  let pinch = 0,
    travel = 0
  const distance = () => {
    const [a, b] = Array.from(pointers.values())
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  const drag = (dx: number, dy: number) => {
    ty -= (dx * 0.215) / zoom
    tp = clamp(tp + (dy * 0.215) / zoom, -85, 85)
    hold = 6
  }
  controls.zoom = (n) => {
    tz = clamp(tz * n, 0.59, 2.65)
  }
  controls.rotate = (n) => drag(n, 0)
  controls.geo = (x, y) => {
    const rect = canvas.getBoundingClientRect()
    const ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2(((x - rect.left) / w) * 2 - 1, 1 - ((y - rect.top) / h) * 2), camera)
    const hit = ray.intersectObject(ground)[0]
    if (!hit?.uv) return
    const { x: lon, y: lat } = hit.uv
    const area = areas[ctx.getImageData(lon * 4096, (1 - lat) * 2048, 1, 1).data[0]]
    const country = area === 'United States of America' ? 'United States' : area
    if (!country || country === 'Ocean') return
    aim(lat * 180 - 90, lon * 360 - 180, 1.35)
    set({ auto: false, countries: [country], city: -1, right: true })
    notify(country)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    controls.zoom(Math.exp(-e.deltaY * 0.0011))
  }
  canvas.ondblclick = (e) => controls.geo(e.clientX, e.clientY)
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    pinch = pointers.size === 2 ? distance() : 0
    vy = vp = travel = 0
  }
  canvas.onpointermove = (e) => {
    const a = pointers.get(e.pointerId)
    if (!a) return
    const dx = e.clientX - a[0],
      dy = e.clientY - a[1]
    travel += Math.abs(dx) + Math.abs(dy)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (pointers.size === 2) {
      const d = distance()
      if (pinch) controls.zoom(d / pinch)
      pinch = d
      return
    }
    drag(dx, dy)
    vy = clamp(-dx * 0.9, -24, 24)
    vp = clamp(dy * 0.7, -16, 16)
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    pointers.delete(e.pointerId)
    if (travel > 8) {
      ty += vy
      tp = clamp(tp + vp, -85, 85)
    }
  }
  const lost = () => {
    ready = false
    set({ webgl: false, intro: false, cinema: false, ready: true })
  }
  canvas.addEventListener('webglcontextlost', lost)
  let prev = performance.now(),
    elapsed = 0,
    it = 0,
    film = 0,
    frame = 0,
    wasIntro = false,
    wasFilm = false,
    shockTime = -5,
    lastShock = 0,
    signature = '',
    autoScale = 1,
    slow = 0
  const nodes = cities.map((c) => document.getElementById('pin' + c.id)!)
  const order = [2, 3, 4, 5, 6, 0, 1, 15, 8, 16, 13, 10, 7, 14, 12, 11, 9, 17]
  const p = new T.Vector3()
  const regional = new Map<string, number>()
  controls.seek = (t) => {
    film = t
    set({ film })
  }
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    const delta = (now - prev) / 1000
    prev = now
    if (!ready || document.hidden) return
    const s = get()
    const dt = s.pause ? 0 : Math.min(0.08, delta)
    if (!s.ready) set({ ready: true })
    if (delta < 0.024) slow = Math.max(0, slow - 1)
    if (delta > 0.034 && s.quality === 'AUTO' && autoScale > 0.61) {
      if (++slow > 50) {
        autoScale -= 0.2
        quality = ''
        slow = 0
      }
    }
    if (w !== canvas.clientWidth || h !== canvas.clientHeight || quality !== s.quality) {
      w = canvas.clientWidth
      h = canvas.clientHeight
      quality = s.quality
      dpr = Math.min(
        devicePixelRatio,
        { LOW: 0.85, MEDIUM: 1, HIGH: 1.6, ULTRA: 2.5 }[quality] ??
          Math.max(0.65, Math.min(1.65, 2300 / w) * autoScale),
      )
      tier =
        quality === 'LOW'
          ? 0
          : quality === 'MEDIUM'
            ? 1
            : quality === 'AUTO'
              ? autoScale < 0.7
                ? 0
                : autoScale < 0.95 || w < 780
                  ? 1
                  : 2
              : quality === 'ULTRA'
                ? 3
                : 2
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      u.scale.value = dpr * 1.45
      stars.geometry.setDrawRange(0, [6500, 12800, 23500, 23500][tier])
      u.detail.value = [0.15, 0.62, 1, 1.08][tier]
    }
    elapsed += dt
    hold -= dt
    if (s.aim !== prevAim) {
      ty = yaw + wrap(s.aim.lon - yaw)
      tp = s.aim.lat
      tz = s.aim.zoom
      prevAim = s.aim
      hold = 4
    }
    if (s.intro && !wasIntro) it = 0
    wasIntro = s.intro
    if (s.intro) {
      it += dt
      if (it > 7) set({ intro: false })
    }
    if (s.cinema && !wasFilm) film = s.film
    wasFilm = s.cinema
    if (s.cinema && !s.pause) {
      film = Math.min(60, film + dt)
      if (Math.floor(film * 10) !== Math.floor(s.film * 10)) set({ film })
      if (film >= 60) set({ pause: true, film })
    }
    const phase = s.intro ? it : s.cinema ? film : 10
    u.intro.value = phase
    u.time.value = elapsed
    if (s.cinema) {
      const stops = [
        [0, 78, 21, 1.3],
        [8, 114, 17, 1],
        [10, 121, 31, 1.65],
        [12, 114, 22, 1.72],
        [14, 104, 1, 1.55],
        [17, 140, 36, 1.38],
        [20, 0, 51, 1.2],
        [25, -74, 41, 1.32],
        [30, -86, 34, 0.95],
        [37, -142, 17, 1],
        [41, -236, 24, 1.1],
        [46, -218, -20, 0.96],
        [55, -210, 0, 0.8],
        [61, -210, 0, 0.6],
      ]
      const j = stops.findIndex((a) => a[0] > film),
        a = stops[j - 1],
        b = stops[j],
        f = ease((film - a[0]) / (b[0] - a[0]))
      ;[ty, tp, tz] = a.slice(1).map((v, k) => T.MathUtils.lerp(v, b[k + 1], f))
    } else if (s.auto && !s.reduced && !s.pause && hold <= 0 && !pointers.size && !s.intro)
      ty += dt * 0.48
    const blend = s.reduced ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * (pointers.size ? 19 : 4.8))
    yaw += (ty - yaw) * blend
    pitch += (tp - pitch) * blend
    zoom += (tz - zoom) * blend
    earth.rotation.set(pitch * rad, -yaw * rad, 0, 'XYZ')
    stars.rotation.y = elapsed * 0.00094 + yaw * rad * 0.052
    const mobile = w <= 900,
      ratio = s.cinema || s.hide ? 0.86 : mobile ? 0.72 : 0.712
    const size = Math.min(
      ratio,
      (w / h) * (mobile || s.cinema ? 0.92 : Math.min(0.54, (w - 2 * Math.max(265, w * 0.245)) / w)),
    )
    camera.zoom =
      size * Math.tan(15 * rad) * Math.sqrt(24) * zoom * (1 + 0.55 * (1 - ease((phase - 1.3) / 4)))
    camera.setViewOffset(
      w,
      h,
      0,
      ((!s.cinema && !s.hide ? (mobile ? 0.085 : 0.031) : 0) -
        (0.19 + (s.cinema ? 0.23 : 0)) * (1 - ease((phase - 1.3) / 4.4))) *
        h,
      w,
      h,
    )
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    earth.updateMatrixWorld()
    const stress = s.cinema
      ? film > 28 && film < 38
        ? Math.sin(((film - 28) * Math.PI) / 10)
        : 0
      : s.stress
    u.beat.value =
      0.55 + Math.sin(elapsed * (0.75 + s.vix * 0.055)) * (0.26 + Math.min(s.vix / 80, 0.65))
    const regionalMode = !s.cinema && s.mod === 4 && s.shocks.some(Boolean)
    u.stress.value = regionalMode ? stress * 0.24 : stress
    if (lastShock !== s.shock) {
      lastShock = s.shock
      shockTime = elapsed
    }
    u.origin.value = points[s.cinema ? 0 : s.origin]
    u.shock.value = s.cinema && stress ? (film - 28) % 3.3 : s.mod === 4 ? elapsed - shockTime : 8
    u.borders.value = s.cinema ? 0 : s.borders || s.layer >= 0 ? 1 : 0
    u.tint.value.set(
      ...([
        [0.19, 0.51, 1],
        [0.25, 0.77, 1],
        [0.06, 0.82, 0.61],
      ][s.theme] as [number, number, number]),
    )
    const key = s.cinema
      ? 'film' + (film > 38 && film < 46)
      : [s.mod, s.countries.join(), s.layer, s.temp, regionalMode ? s.shocks.join() : ''].join('|')
    if (key !== signature) {
      signature = key
      const bytes = palette.image.data as Uint8Array
      bytes.fill(0)
      u.dim.value = !s.cinema && s.countries.length ? 1 : 0
      if (s.cinema ? film > 38 && film < 46 : s.layer >= 0)
        paint(bytes, areas, s.cinema ? 2 : s.layer, s.cinema ? 3 : s.temp)
      regional.clear()
      if (regionalMode)
        for (const { area, country, change } of regionalMoves(s.shocks)) {
          regional.set(country, change)
          const id = areas.indexOf(area)
          const alpha = Math.round(Math.min(141, 22 + Math.abs(change) * 610))
          if (id > 0 && change !== 0)
            bytes.set(change > 0 ? [52, 219, 164, alpha] : [253, 80, 79, alpha], 4 * id)
        }
      for (const country of s.cinema ? [] : s.countries) {
        const i = areas.indexOf(country === 'United States' ? 'United States of America' : country)
        if (i > 0) bytes.set([255, 181, 76, 104], i * 4)
      }
      palette.needsUpdate = true
    }
    const cameraFront = onGlobe(pitch, yaw)
    const selected = !s.cinema && s.city >= 0 && s.mod < 2
    const transition = s.reduced ? 1 : 1 - Math.exp(-Math.min(delta, 0.12) * 6)
    u.focusCity.value += (Number(selected) - u.focusCity.value) * transition
    u.focusPeer.value += (Number(selected && s.peer >= 0) - u.focusPeer.value) * transition
    if (selected) {
      u.cityNormal.value.copy(points[s.city])
      if (s.peer >= 0) u.peerNormal.value.copy(points[s.peer])
    }
    for (const r of routes) {
      const related = r.from === s.city || r.to === s.city
      const pair = related && (r.from === s.peer || r.to === s.peer)
      r.group.visible = (s.flow || s.cinema) && (s.cinema || s.kind < 0 || s.kind === r.type)
      const front = Math.max(points[r.from].dot(cameraFront), points[r.to].dot(cameraFront))
      let intensity = selected ? (related ? (s.peer < 0 ? 1.56 : pair ? 2.14 : 0.48) : 0.072) : 0.98
      if (!s.cinema && (s.mod === 5 || s.mod === 3 || regionalMode)) intensity *= 0.44
      if (s.cinema) intensity *= 0.32 + 0.68 * ease((film - 7) / 3)
      r.strength.value += (intensity * ease((front + 0.04) * 4) - r.strength.value) * transition
      r.group.children[1].visible = tier > 0
      if (r.strength.value < 0.002) r.group.visible = false
      pulse.setX(r.i, r.group.visible ? r.strength.value : 0)
    }
    pulse.needsUpdate = true
    const goal = s.cinema ? ease((film - 45.3) / 2) * (1 - ease((film - 54) / 2.7)) : Number(s.mod === 6)
    mix += (goal - mix) * blend * 0.59
    if (mix > 0.001 && !gal) gal = galaxy(scene)
    earth.scale.setScalar(Math.max(0.0001, 1 - mix))
    earth.visible = mix < 0.995 && (!s.cinema || film < 54)
    gal?.(elapsed, s.cinema && film > 56.7 ? 0 : mix, (yaw - 116) * rad, camera, w, h)
    const rects: number[][] = []
    const textScale = w >= 2200 && h >= 1250 && !s.cinema ? clamp(w / 1980, 1, 2) : 1
    for (const i of order) {
      const el = nodes[i]
      if (!el) continue
      p.copy(points[i]).applyMatrix4(earth.matrixWorld)
      const visible =
        (!s.intro || phase < 4.7 || phase > 6.4) &&
        mix < 0.05 &&
        p.z > 0.208 &&
        (s.cinema || s.labels) &&
        (s.mod !== 2 || s.cinema || s.hide) &&
        phase > 2 + (cities[i].lon > 65 ? 0 : cities[i].lon > -25 ? 0.62 : 1.22) &&
        (!s.cinema || (film >= 8 && film < 46))
      if (!visible) {
        el.style.display = 'none'
        continue
      }
      p.project(camera)
      const x = ((p.x + 1) * w) / 2,
        y = ((1 - p.y) * h) / 2
      const label = el.lastElementChild as HTMLElement
      const side =
        x > w - 85 ? -1 : x < 85 ? 1 : [2, 5, 6, 8, 13, 14, 0, 10, 12, 17].includes(i) ? 1 : -1
      const z = [-10, -16, 7, -5, 16, -17, -9, 14, -9, 16, 0, 24, 13, -9, -37, 5, -20, 29][i] * textScale
      const l = side > 0 ? x + 16 : x - 16 - cities[i].name.length * 7.2 * textScale,
        rr = side > 0 ? x + 16 + cities[i].name.length * 7.2 * textScale : x - 16
      const collision = rects.some(
        ([a, b, c]) => a < rr + 6 && b > l - 6 && Math.abs(c - y - z) < 22 * textScale,
      )
      const major =
        (s.cinema || s.hide || (y + z > h * 0.11 && y + z < h * 0.87)) &&
        l > 3 &&
        rr < w - 3 &&
        !collision &&
        (s.city === i || ![17, 14, 7, 11, 9].includes(i) || zoom > 1.25)
      if (major) rects.push([l, rr, y + z])
      el.style.display = 'block'
      const neighbour =
        selected &&
        routes.some((r) => (r.from === s.city && r.to === i) || (r.to === s.city && r.from === i))
      el.style.setProperty(
        '--visibility',
        selected && s.city !== i && s.peer !== i ? (neighbour && s.peer < 0 ? '.85' : '.28') : '1',
      )
      el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      el.className =
        'pin' +
        (major ? ' major' : '') +
        (!s.cinema && (s.city === i || s.peer === i) ? ' selected' : '') +
        (side < 0 ? ' west' : '') +
        ((
          regionalMode
            ? (regional.get(cities[i].country) ?? 0) < -0.02
            : stress > 0.28 && points[i].distanceTo(u.origin.value) < 1.5
        )
          ? ' danger'
          : '')
      label.style.top = z + 'px'
    }
    draw()
    capture(renderer, draw, film)
  }
  frame = requestAnimationFrame(tick)
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost', lost)
    canvas.onwheel =
      canvas.ondblclick =
      canvas.onpointerdown =
      canvas.onpointermove =
      canvas.onpointerup =
      canvas.onpointercancel =
        null
    controls.geo = controls.seek = controls.zoom = controls.rotate = () => {}
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line || o instanceof T.Sprite) {
        o.geometry.dispose()
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    for (const v of Object.values(u)) if (v.value instanceof T.Texture) v.value.dispose()
    lens.dispose()
    renderer.dispose()
  }
}
