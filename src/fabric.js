import { fitImage } from './art.js'
import * as T from 'three'

// The plane's vertex positions are in pixels. The same geometry fits both
// screenshots, so changing views only needs a texture swap.
export function createFabric(canvas) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const textures = new Map()
  const uniforms = {
    print: { value: null },
    size: { value: new T.Vector2() },
    center: { value: new T.Vector2() },
    pull: { value: new T.Vector2() },
    clock: { value: 0 },
    wave: { value: 0 },
    pressure: { value: 0 },
  }
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 2400)
  camera.position.z = 1200
  const cloth = new T.Mesh(
    new T.PlaneGeometry(1, 1, 132, 86),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
      uniform vec2 size,center,pull;
      uniform float clock,wave,pressure;
      varying vec2 tex;
      varying vec3 surface;

      void main(){
        tex = uv;
        vec2 point = (uv - 0.5) * size;
        vec2 delta = (point-center)/size.y;
        float radius = length(delta);
        float influence = exp(-4.6*radius*radius);
        float roll = sin(uv.x*8.0-5.4*clock+uv.y*2.9);
        float crest = cos(uv.x*15.0-7.0*clock-uv.y*3.4);
        float height = wave*(0.084*roll + 0.032*crest)*(0.28+uv.x);
        height += pressure*(0.16*influence+0.029*sin(23.0*radius-clock*7.0)*exp(-2.7*radius));
        // Neighbours follow the grabbed point. The free edge catches the wave.
        point += pull*influence + vec2(-0.21,0.58)*height*size.y;
        point *= 1.0+height*0.12;
        surface = vec3(point, height*size.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(surface,1.0);
      }`,
      fragmentShader: `
      uniform sampler2D print;
      varying vec2 tex;
      varying vec3 surface;
      void main(){
        vec3 n=normalize(cross(dFdx(surface),dFdy(surface)));
        vec3 ink=texture2D(print,tex).rgb;
        float glint=pow(max(0.0,dot(n,normalize(vec3(-0.49,0.4,0.83)))),14.0);
        float light=clamp(1.0+0.5*n.y-0.29*n.x,0.42,1.33);
        gl_FragColor=vec4(ink*light+max(0.0,glint-0.075)*vec3(0.22,0.2,0.26),1.0);
      }`,
    }),
  )
  cloth.frustumCulled = false
  scene.add(cloth)
  return (image, w, h, t, wind, touch) => {
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false)
      Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
      camera.updateProjectionMatrix()
    }
    if (!textures.has(image)) {
      const texture = new T.Texture(image)
      texture.needsUpdate = true
      textures.set(image, texture)
    }
    const scale = fitImage(image, w, h)
    uniforms.print.value = textures.get(image)
    uniforms.clock.value = t
    uniforms.wave.value = wind
    uniforms.pressure.value = touch.force
    uniforms.size.value.set(image.width * scale, image.height * scale)
    uniforms.center.value.set((touch.x - 0.5) * w, (0.5 - touch.y) * h)
    uniforms.pull.value.set(touch.dx * w, -touch.dy * h)
    renderer.render(scene, camera)
  }
}
