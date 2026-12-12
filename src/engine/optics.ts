import * as T from 'three'

// The colour buffer keeps values above display white until the final pass.
// Use a quarter-resolution separable blur and leave the in-focus surface sharp.
const vertex = `
varying vec2 vUv;
void main() { vUv=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const blur = `
uniform sampler2D source;
uniform vec2 stride;
uniform float threshold;
varying vec2 vUv;
vec3 sampleLight(vec2 uv) {
 vec3 c=texture2D(source,uv).rgb;
 float y=dot(c,vec3(.28,.58,.14));
 return min(c,vec3(3.))*mix(1.,smoothstep(.28,.92,y),threshold);
}
void main() {
 vec3 c=sampleLight(vUv)*.227027;
 c+=(sampleLight(vUv+stride*1.384615)+sampleLight(vUv-stride*1.384615))*.316216;
 c+=(sampleLight(vUv+stride*3.230769)+sampleLight(vUv-stride*3.230769))*.070270;
 gl_FragColor=vec4(c,1.);
}
`
const finish = `
uniform sampler2D source,depthMap,haze;
uniform vec2 pixel;
uniform float bloom,focus;
varying vec2 vUv;
void main(){
 vec3 c=texture2D(source,vUv).rgb;
 float d=texture2D(depthMap,vUv).x;
 float z=.02*45./(45.-d*44.98);
 float coc=smoothstep(.24,1.21,abs(z-focus));
 if(coc>.01){
   vec2 r=pixel*coc;
   vec3 blurred=texture2D(source,vUv+r*vec2(.87,.5)).rgb+
   texture2D(source,vUv+r*vec2(-.87,.5)).rgb+
   texture2D(source,vUv+r*vec2(0.,-1.)).rgb;
   c=mix(c,blurred/3.,coc*(d>.9999?.29:.47));
 }
 c+=texture2D(haze,vUv).rgb*bloom;
 // Soft shoulder protects the colour of the brightest lights.
 vec3 hi=max(c-.79,0.);
 c=min(c,.79)+.21*(1.-exp(-hi/.21));
 gl_FragColor=vec4(c,1.);
}
`
export function optics(renderer: T.WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const size = new T.Vector2()
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const source = new T.WebGLRenderTarget(1, 1, {
    type,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const haze = new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false })
  const ping = haze.clone()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const make = (fragmentShader: string, uniforms: Record<string, T.IUniform>) =>
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader,
      depthWrite: false,
      depthTest: false,
    })
  const horizontal = make(blur, {
    source: { value: source.texture },
    stride: { value: new T.Vector2() },
    threshold: { value: 1 },
  })
  const vertical = make(blur, {
    source: { value: ping.texture },
    stride: { value: new T.Vector2() },
    threshold: { value: 0 },
  })
  const output = make(finish, {
    source: { value: source.texture },
    pixel: { value: new T.Vector2() },
    depthMap: { value: source.depthTexture },
    haze: { value: haze.texture },
    focus: { value: 4.1 },
    bloom: { value: 0.24 },
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), horizontal)
  quad.frustumCulled = false
  let active = false
  const release = () => {
    source.dispose()
    ping.dispose()
    haze.dispose()
    active = false
  }
  return {
    draw(scene: T.Scene, view: T.Camera, tier: number, galaxy: number) {
      if (tier === 0) {
        if (active) release()
        renderer.render(scene, view)
        return
      }
      renderer.getDrawingBufferSize(size)
      const w = size.x,
        h = size.y
      const samples = tier >= 2 && w * h < 4100000 ? Math.min(renderer.capabilities.maxSamples, 4) : 0
      if (source.samples !== samples) {
        source.dispose()
        source.samples = samples
      }
      source.setSize(w, h)
      const nx = Math.ceil(w / 4),
        ny = Math.ceil(h / 4)
      ping.setSize(nx, ny)
      haze.setSize(nx, ny)
      active = true
      renderer.setRenderTarget(source)
      renderer.render(scene, view)
      horizontal.uniforms.stride.value.set(1 / nx, 0)
      quad.material = horizontal
      renderer.setRenderTarget(ping)
      renderer.render(quad, camera)
      vertical.uniforms.stride.value.set(0, 1 / ny)
      quad.material = vertical
      renderer.setRenderTarget(haze)
      renderer.render(quad, camera)
      output.uniforms.pixel.value
        .set(1 / w, 1 / h)
        .multiplyScalar(Math.max(0.88, Math.min(2.8, h / 930)))
      output.uniforms.bloom.value = (tier === 1 ? 0.17 : 0.29) + 0.06 * galaxy
      output.uniforms.focus.value = 4.1 + 0.69 * galaxy
      quad.material = output
      renderer.setRenderTarget(null)
      renderer.render(quad, camera)
    },
    dispose() {
      release()
      quad.geometry.dispose()
      for (const mat of [horizontal, vertical, output]) mat.dispose()
    },
  }
}
