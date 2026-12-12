import * as T from 'three'
import { corr, frontier, mu, sigma } from '../finance/model'
import { random } from '../data/markets'
import { get } from '../store'
export function galaxy(scene: T.Scene) {
  const root = new T.Group(),
    rng = random(6324)
  scene.add(root)
  const uniforms = { clock: { value: 0 } }
  function planet(color: T.Color, star = false) {
    const m = new T.Mesh(
      new T.SphereGeometry(1, 48, 32),
      new T.ShaderMaterial({
        uniforms: { ...uniforms, tone: { value: color }, star: { value: star ? 1 : 0 } },
        vertexShader: `varying vec3 n,p;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform float clock,star;uniform vec3 tone;varying vec3 n,p;void main(){
 float band=sin(p.y*29.+sin(p.x*8.+clock*.2)*1.1+sin(p.z*19.)*.43);
 float sun=pow(max(0.,dot(normalize(n),normalize(vec3(-.7,.63,.38)))),.86);
 float rim=pow(1.-max(n.z,0.),2.);
 vec3 col=tone*((.88+band*.09)*sun+.072+rim*.53)+pow(sun,8.)*.5;
 gl_FragColor=vec4(mix(col,vec3(1.,.65,.26)*(1.+n.z*.7+band*.09),star),1.);}`,
      }),
    )
    root.add(m)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color,
        transparent: true,
        opacity: star ? 1 : 0.6,
      }),
    )
    root.add(aura)
    return { m, aura }
  }
  const pixels = new Uint8Array(128 * 128 * 4)
  for (let i = 0; i < 128 ** 2; i++) {
    const d = Math.hypot((i % 128) - 64, Math.floor(i / 128) - 64) / 64
    pixels.set([255, 255, 255, Math.min(255, Math.exp(-d * 5.9) * 420)], i * 4)
  }
  const glow = new T.DataTexture(pixels, 128, 128)
  glow.needsUpdate = true
  const core = planet(new T.Color(1, 0.53, 0.16), true)
  core.m.scale.setScalar(0.102)
  core.aura.scale.setScalar(1.1)
  const pts: number[] = [],
    hues: number[] = []
  for (let i = 0; i < 14500; i++) {
    const a = rng() * Math.PI * 2,
      r = 0.11 + rng() ** 0.85 * 0.96,
      d = (rng() - 0.5) * 0.19 * (0.22 + r)
    const v = 0.3 + rng() * 0.65
    pts.push(Math.cos(a) * r, d + Math.sin(a * 3) * 0.017, Math.sin(a) * r)
    hues.push(v, v * (0.52 + 0.46 * r), v * (0.28 + 0.82 * r))
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  dust.setAttribute('color', new T.Float32BufferAttribute(hues, 3))
  const disk = new T.Points(
    dust,
    new T.PointsMaterial({
      vertexColors: true,
      size: 0.0042,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(disk)
  const bodies = mu.map((ret, i) => {
    const value = (ret - 0.03) / 0.066
    const hue =
      value < 0.6
        ? new T.Color(0.18, 0.43, 0.98).lerp(new T.Color(0.2, 0.86, 0.8), value / 0.6)
        : new T.Color(0.2, 0.86, 0.8).lerp(new T.Color(1, 0.57, 0.2), (value - 0.6) / 0.4)
    const orb = planet(hue)
    const r = 0.24 + sigma[i] * 3.42
    const ring = new T.Mesh(
      new T.RingGeometry(r - 0.00125, r + 0.00125, 176),
      new T.MeshBasicMaterial({
        color: hue,
        transparent: true,
        opacity: 0.5,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    ring.rotation.x = Math.PI / 2
    const group = new T.Group()
    group.rotation.z = 0.22 * Math.sin(i * 3.51)
    group.rotation.x = 0.18 * Math.cos(i * 4.31)
    group.add(ring, orb.m, orb.aura)
    root.add(group)
    return { ...orb, group, r, ring }
  })
  const links = corr.flatMap((row, i) =>
    row.flatMap((r, j) => {
      if (i >= j || r < 0.42) return []
      const geom = new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3()])
      const l = new T.Line(
        geom,
        new T.LineBasicMaterial({ color: '#95d8ff', transparent: true, opacity: r * 0.5 }),
      )
      l.frustumCulled = false
      root.add(l)
      return [{ i, j, l }]
    }),
  )
  const path = new T.CatmullRomCurve3(
    frontier()
      .filter((p, i, a) => i === 0 || p.vol - a[i - 1].vol > 0.00003)
      .map((p) => new T.Vector3(-0.88 + p.vol * 7.9, 0.12 + (p.ret - 0.03) * 7.6, -0.66 + 3 * p.vol)),
  )
  for (const size of [0.003, 0.01, 0.022]) {
    const curve = new T.Mesh(
      new T.TubeGeometry(path, 150, size, 6),
      new T.MeshBasicMaterial({
        color: '#ffd596',
        transparent: true,
        opacity: size < 0.005 ? 1 : size < 0.015 ? 0.17 : 0.055,
        blending: T.AdditiveBlending,
      }),
    )
    root.add(curve)
  }
  // Reuse vectors and buffers while the orbits rotate.
  const pos = new T.Vector3(),
    endpoint = new T.Vector3()
  const projected = mu.map((_, i) => ({ i, x: 0, y: 0, radius: 0, weight: get().weights[i], side: 0 }))
  const ranked = projected.slice()
  const curveSamples = path.getPoints(18)
  const guide = curveSamples.map(() => new T.Vector3())
  const occupied = mu.map(() => ({ x: 0, y: 0, hw: 0 }))
  let prev = 0
  return (t: number, k: number, rotation: number, camera: T.Camera, w: number, h: number) => {
    root.visible = k > 0.001
    if (!root.visible) return
    const dt = Math.max(0.008, Math.min(0.1, t - prev))
    prev = t
    uniforms.clock.value = t
    root.scale.setScalar(Math.max(k, 0.0001))
    root.rotation.set(0.59 + Math.sin(t * 0.075) * 0.085, rotation, -0.14)
    disk.rotation.y = t * 0.022
    const s = get()
    root.updateMatrixWorld()
    bodies.forEach(({ m, group, r, aura, ring }, i) => {
      const screen = projected[i]
      screen.weight += (s.weights[i] - screen.weight) * (s.reduced ? 1 : 1 - Math.exp(-dt * 7))
      const weight = screen.weight,
        on = i === s.focusAsset
      group.visible = weight > 0.04
      ring.material.opacity = on ? 0.98 : 0.42
      const a = i * 2.397 + (t * 0.076) / (0.43 + r) + 0.006 * (weight - 10)
      const radius = (0.023 + Math.sqrt(weight) * 0.012) * Math.min(1, weight)
      m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      aura.position.copy(m.position)
      m.scale.setScalar(radius)
      aura.scale.setScalar(radius * (on ? 11 : 6))
      m.rotation.y = t * 0.21 + i
      if (s.mod !== 6 || s.cinema) return
      const v = m.getWorldPosition(pos).project(camera)
      screen.x = ((v.x + 1) * w) / 2
      screen.y = ((1 - v.y) * h) / 2
      screen.radius = Math.max(6, radius * Math.min(h * 0.44, w * 0.54) * s.aim.zoom)
    })
    if (s.mod === 6 && !s.cinema) {
      let count = 0
      guide.forEach((v, j) => {
        v.copy(curveSamples[j]).applyMatrix4(root.matrixWorld).project(camera)
        v.set((1 + v.x) * w * 0.5, (1 - v.y) * h * 0.5, 0)
      })
      ranked.sort(
        (a, b) =>
          Number(b.i === s.focusAsset) - Number(a.i === s.focusAsset) || s.weights[b.i] - s.weights[a.i],
      )
      const margin = w <= 900 ? 6 : Math.max(265, w * 0.244)
      const minX = s.hide || !s.left ? 6 : margin,
        maxX = w - (s.hide || !s.right ? 6 : margin)
      const height = Math.min(38, Math.max(21, w * 0.012))
      for (const p of ranked) {
        const el = document.getElementById('planet' + p.i)
        if (!el) continue
        el.style.display = 'none'
        if (!s.weights[p.i] || k < 0.91 || s.hide) continue
        const hw = Math.min(87, Math.max(39, w * 0.025))
        for (const side of p.side ? [p.side, -p.side] : [1, -1]) {
          const x = p.x,
            y = p.y + side * (p.radius + height / 2 + 3)
          if (x - hw < minX || x + hw > maxX || y < h * 0.115 || y > h * 0.81) continue
          if (
            projected.some(
              (q) =>
                q.i !== p.i &&
                s.weights[q.i] &&
                Math.abs(q.x - x) < hw + q.radius &&
                Math.abs(q.y - y) < height / 2 + q.radius,
            )
          )
            continue
          if (guide.some((q) => Math.abs(x - q.x) < hw + 10 && Math.abs(y - q.y) < height * 0.72))
            continue
          let clash = false
          for (let i = 0; i < count; i++) {
            const q = occupied[i]
            if (Math.abs(q.x - x) < hw + q.hw + 3 && Math.abs(q.y - y) < height + 3) {
              clash = true
              break
            }
          }
          if (clash) continue
          const q = occupied[count++]
          q.x = x
          q.y = y
          q.hw = hw
          p.side = side
          el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
          el.style.display = 'block'
          break
        }
      }
    }
    links.forEach(({ i, j, l }) => {
      l.visible = bodies[i].group.visible && bodies[j].group.visible
      if (!l.visible) return
      const pos = l.geometry.attributes.position
      for (let index = 0; index < 2; index++) {
        const b = bodies[index ? j : i]
        endpoint.copy(b.m.position).applyQuaternion(b.group.quaternion)
        pos.setXYZ(index, endpoint.x, endpoint.y, endpoint.z)
      }
      pos.needsUpdate = true
    })
  }
}
