import * as T from 'three'
import { cities, colors, flows, random } from '../data/markets'
import { flowVertex, flowFragment, starVertex, starFragment } from './shaders'
export const rad = Math.PI / 180
export const onGlobe = (lat: number, lon: number) =>
  new T.Vector3(
    Math.cos(lat * rad) * Math.sin(lon * rad),
    Math.sin(lat * rad),
    Math.cos(lat * rad) * Math.cos(lon * rad),
  )
export const points = cities.map((c) => onGlobe(c.lat, c.lon))
export function sky(time: { value: number }, scale: { value: number }) {
  const rng = random(),
    g = new T.BufferGeometry(),
    pos = [],
    sizes = [],
    rgb = []
  for (let i = 0; i < 23500; i++) {
    const p = onGlobe(Math.asin(rng() * 2 - 1) / rad, 360 * rng()).multiplyScalar(11 + rng() * 12)
    pos.push(...p.toArray())
    const power = rng() ** 6
    sizes.push(1 + rng() * 1.4 + power * 1.8)
    const v = 0.22 + power * 0.72
    rgb.push(v * (0.64 + rng() * 0.52), v * 0.87, v)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('hue', new T.Float32BufferAttribute(rgb, 3))
  g.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  return new T.Points(
    g,
    new T.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      uniforms: { time, scale },
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: T.AdditiveBlending,
    }),
  )
}
export function network(parent: T.Group, time: { value: number }, intro: { value: number }) {
  return flows.map(({ from, to, value, change, type }, i) => {
    const a = points[from],
      b = points[to],
      axis = a.clone().cross(b).normalize(),
      angle = a.angleTo(b)
    const height = lift(angle, i)
    const vertices = Array.from({ length: 81 }, (_, k) => {
      const f = k / 80
      return a
        .clone()
        .applyAxisAngle(axis, angle * f)
        .multiplyScalar(1.004 + Math.sin(Math.PI * f) * height)
    })
    const path = new T.CatmullRomCurve3(vertices)
    const strength = { value: 1 }
    const group = new T.Group()
    for (const glow of [false, true]) {
      const mat = new T.ShaderMaterial({
        uniforms: {
          time,
          intro,
          strength,
          offset: { value: (i * 0.618) % 1 },
          speed: { value: 0.085 + change * 0.004 },
          shine: { value: glow ? 0.16 : 1 },
          color: { value: new T.Color(colors[type]).convertLinearToSRGB() },
        },
        vertexShader: flowVertex,
        fragmentShader: flowFragment,
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
        blending: T.AdditiveBlending,
      })
      group.add(
        new T.Mesh(new T.TubeGeometry(path, 88, (0.00088 + value * 0.000013) * (glow ? 4 : 1), 5), mat),
      )
    }
    parent.add(group)
    return { strength, group, from, to, type, i }
  })
}

// Camera-facing glints. Each instance computes its lifted great-circle position
// on the GPU, sharing phase and speed with the trail in the tube shader.
export function streams(parent: T.Group, time: T.IUniform, intro: T.IUniform, scale: T.IUniform) {
  const g = new T.InstancedBufferGeometry()
  const base = new T.PlaneGeometry(2, 2)
  g.setIndex(base.index)
  g.setAttribute('position', base.getAttribute('position'))
  g.setAttribute('uv', base.getAttribute('uv'))
  const count = flows.length
  const strength = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(
    T.DynamicDrawUsage,
  )
  const values: number[] = [],
    start: number[] = [],
    side: number[] = [],
    color: number[] = []
  flows.forEach(({ from, to, value, change, type }, i) => {
    const a = points[from],
      b = points[to],
      angle = a.angleTo(b)
    start.push(...a.toArray())
    side.push(...b.clone().addScaledVector(a, -a.dot(b)).normalize().toArray())
    color.push(...new T.Color(colors[type]).convertLinearToSRGB().toArray())
    values.push(angle, lift(angle, i), 0.085 + change * 0.004, 1 + value * 0.007)
  })
  g.instanceCount = count
  for (const [key, array] of Object.entries({ start, side, color, params: values })) {
    g.setAttribute(
      key,
      new T.InstancedBufferAttribute(new Float32Array(array), key === 'params' ? 4 : 3),
    )
  }
  g.setAttribute('visibility', strength)
  const material = new T.ShaderMaterial({
    uniforms: { time, intro, scale },
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    vertexShader: `
 attribute vec3 start,side,color;
 attribute vec4 params;
 attribute float visibility;
 uniform float time,intro,scale;
 varying vec3 light;
 varying vec2 disc;
 void main(){
 float offset=fract(float(gl_InstanceID)*.618);
 float phase=time*params.z+offset;
 float p=fract(phase+.025*sin(6.283185*phase));
 float a=params.x*p;
 vec3 point=(start*cos(a)+side*sin(a))*(1.006+sin(p*3.14159)*params.y);
 vec4 view=modelViewMatrix*vec4(point,1.);
 view.xy+=position.xy*.0115*params.w;
 gl_Position=projectionMatrix*view;
 light=color*visibility*smoothstep(.0,.055,min(p,1.-p))*smoothstep(2.4+offset,3.52+offset,intro);
 disc=position.xy;
 }`,
    fragmentShader: `varying vec3 light; varying vec2 disc;
 void main(){float r=dot(disc,disc);gl_FragColor=vec4(light*(2.7*exp(-28.*r)+.57*exp(-4.6*r)),0.);}`,
  })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  parent.add(mesh)
  return strength
}
function lift(angle: number, i: number) {
  return (0.064 + 0.09 * angle) * (0.72 + ((i * 13) % 7) / 15)
}
