import { useEffect, useRef } from 'react'
import * as T from 'three'
import { get } from '../store'
export function Orb() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    if (!canvas.getContext('webgl2')) return
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
    renderer.setSize(144, 144, false)
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(40, 1, 0.1, 10)
    camera.position.z = 3.45
    const geometry = new T.BufferGeometry(),
      pos = [],
      colors = []
    for (let i = 0; i < 2100; i++) {
      const y = i / 1050 - 1,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996
      const f = 1 + 0.075 * Math.sin(a * 4 + y * 7)
      pos.push(f * r * Math.cos(a), y, f * r * Math.sin(a))
      colors.push(...(Math.cos(2 * a + y * 5) > 0.12 ? [1, 0.73, 0.33] : [0.29, 0.72, 1]))
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const material = new T.PointsMaterial({
      size: 0.029,
      transparent: true,
      opacity: 0.87,
      vertexColors: true,
      blending: T.AdditiveBlending,
    })
    const globe = new T.Points(geometry, material)
    scene.add(globe)
    let frame = 0,
      t = 0,
      last = 0
    function draw(now: number) {
      frame = requestAnimationFrame(draw)
      const s = get()
      if (now - last < 40 || document.hidden) return
      last = now
      if (!s.reduced && !s.pause)
        t += { Idle: 0.012, Listening: 0.043, Thinking: 0.115, Speaking: 0.067 }[s.orb] || 0.012
      globe.rotation.set(0.4 * Math.sin(t), t, 0.42)
      globe.scale.setScalar(0.97 + (s.orb === 'Idle' ? 0.025 : 0.1) * Math.sin(t * 5))
      renderer.render(scene, camera)
    }
    draw(200)
    return () => {
      cancelAnimationFrame(frame)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }, [])
  return <canvas className="orb" ref={ref} />
}
