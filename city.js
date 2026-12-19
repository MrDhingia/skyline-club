// A fictional city at dusk around the tower: towers with lit windows, glowing streets,
// streams of traffic, a dark sea to the north, hills on the horizon and an sunset glow sky.
import * as THREE from 'three'

export const TOWER = { size: 44, height: 320 }
const BLOCK = 110, ROAD = 20, HALF = 2860, SEA_Z = -1650

// shared atmosphere
export const ATM = {
  uTime: { value: 0 },
  uFogCol: { value: new THREE.Color('#17262d') },
  uGlowCol: { value: new THREE.Color('#b8461f') },
  uGlowDir: { value: new THREE.Vector3(-1, 0, 0.25).normalize() },
  uFogDen: { value: 0.00036 },
}

const LOG_V = `#include <common>
#include <logdepthbuf_pars_vertex>
`
const LOG_F = `#include <common>
#include <logdepthbuf_pars_fragment>
`
const ATMO = /* glsl */`
uniform vec3 uFogCol, uGlowCol, uGlowDir; uniform float uFogDen, uTime;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// fog that turns warm in the direction of the sunset glow, and thins with height
vec3 atmo(vec3 c, vec3 w){
  vec3 d = w - cameraPosition; float dist = length(d); vec3 v = d / dist;
  float g = pow(max(dot(normalize(v.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 3.0);
  vec3 fc = mix(uFogCol, uGlowCol * 0.85, g * 0.55);
  float den = uFogDen * mix(1.0, 0.55, smoothstep(0.0, 500.0, w.y));
  float f = 1.0 - exp(-den * den * dist * dist);
  return mix(c, fc, clamp(f, 0.0, 1.0));
}`

/* ---------------- buildings ---------------- */
const B_VERT = LOG_V + /* glsl */`
attribute vec4 a;
varying vec3 vW; varying vec3 vN; varying vec4 vA; varying float vY;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vA = a; vY = position.y;
  gl_Position = projectionMatrix * viewMatrix * w;
  #include <logdepthbuf_vertex>
}`
const B_FRAG = LOG_F + ATMO + /* glsl */`
varying vec3 vW; varying vec3 vN; varying vec4 vA; varying float vY;
void main(){
  #include <logdepthbuf_fragment>
  vec3 N = normalize(vN);
  float roof = vA.y, seed = vA.z, H = vA.w;
  float r1 = fract(seed * 7.13 + .17), r2 = fract(seed * 13.7 + .31), r3 = fract(seed * 31.3);
  bool glassy = H > 70.0 ? r1 > 0.25 : r1 > 0.8;
  vec3 base = glassy ? mix(vec3(.035, .05, .065), vec3(.06, .075, .09), r2) : mix(vec3(.07, .065, .06), vec3(.11, .1, .09), r2);
  // dusk light: cool sky from above, warm sunset glow from the west
  float sky = N.y * .5 + .5;
  float warm = max(dot(N, uGlowDir), 0.0);
  vec3 lit = base * (vec3(.32, .42, .5) * sky + vec3(.9, .42, .22) * warm * .55 + .05);
  vec3 col; vec3 emis = vec3(0.0);
  if (roof > .5) {
    col = lit * .8;
  } else {
    float fh = glassy ? 3.8 : 3.3, cw = glassy ? 1.9 : 3.1;
    float fu = vA.x / cw, fv = vY / fh;
    vec2 cell = floor(vec2(fu, fv)), f = fract(vec2(fu, fv));
    float winS = glassy ? step(.08, f.x) * step(.2, f.y) : step(.22, f.x) * step(f.x, .78) * step(.3, f.y) * step(f.y, .82);
    float aa = clamp(1.6 - max(fwidth(fu), fwidth(fv)) * 2.0, 0.0, 1.0);
    float win = mix(glassy ? .75 : .3, winS, aa);
    vec3 V = normalize(vW - cameraPosition), R = reflect(V, N);
    float fres = .04 + .96 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
    float rg = pow(max(dot(normalize(R.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 4.0) * smoothstep(-.1, .3, R.y) * (1.0 - smoothstep(.3, .9, R.y));
    vec3 refl = mix(vec3(.05, .09, .12), vec3(.85, .38, .18), rg) * (glassy ? 1.0 : .4);
    col = mix(lit, lit * .6 + refl * mix(.25, 1.0, fres), win);
    float on = step(.62 - .2 * r3, h21(cell + seed * 17.0)) * mix(.3, 1.0, step(.3, h21(vec2(cell.y, seed * 9.0))));
    vec3 wc = mix(vec3(1.0, .68, .38), vec3(.72, .86, 1.0), step(.58, h21(vec2(seed, cell.y * .37))));
    emis += wc * mix(.2 * win, on * winS, aa) * .5;
    emis += (1.0 - step(5.0, vY)) * vec3(1.0, .75, .5) * .3;   // lit lobbies
    if (glassy && H > 150.0 && H < 300.0) emis += mix(vec3(.4, .7, 1.4), vec3(1.4, .5, 1.1), r3) * smoothstep(H - 8.0, H - 2.0, vY) * .9;
    col *= mix(.5, 1.0, smoothstep(0.0, 20.0, vY));
  }
  gl_FragColor = vec4(atmo(col + emis, vW), 1.0);
}`

/* ---------------- ground with procedural streets ---------------- */
const G_VERT = LOG_V + /* glsl */`
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
#include <logdepthbuf_vertex>
}`
const G_FRAG = LOG_F + ATMO + /* glsl */`
varying vec3 vW;
uniform float uSeaZ, uHalf;
void main(){
  #include <logdepthbuf_fragment>
  vec2 g = vW.xz / ${BLOCK.toFixed(1)};
  vec2 f = abs(fract(g) - .5) * ${BLOCK.toFixed(1)};
  float m = max(f.x, f.y);
  float road = smoothstep(44.0, 45.2, m);
  vec3 c = mix(vec3(.018, .02, .024), vec3(.03, .03, .033), road);
  // street lamps every 26 m along both kerbs
  float along = (f.x > f.y) ? vW.z : vW.x;
  float kerb = exp(-pow((m - 46.5) * .9, 2.0)) + exp(-pow((m - 53.5) * .9, 2.0));
  float lamp = exp(-pow((fract(along / 26.0) - .5) * 7.0, 2.0));
  c += vec3(1.0, .55, .2) * kerb * (.25 + lamp * .9) * road;
  // the centre line of the avenues
  c += vec3(.5, .45, .35) * exp(-pow((m - 55.0) * 3.0, 2.0)) * step(.5, fract(along / 8.0)) * .25;
  // courtyards and plazas inside blocks: faint warm pools
  float pool = h21(floor(g)) ;
  c += vec3(1.0, .7, .45) * .05 * step(.7, pool) * (1.0 - road) * exp(-m * .04);
  float beyond = max(abs(vW.x), abs(vW.z)) - uHalf;
  c *= 1.0 - smoothstep(0.0, 400.0, beyond) * .8;
  // the corniche: a bright road along the sea
  c += vec3(1.0, .6, .3) * exp(-pow((vW.z - uSeaZ - 14.0) * .25, 2.0)) * .5 * (.6 + .4 * exp(-pow((fract(vW.x / 22.0) - .5) * 6.0, 2.0)));
  gl_FragColor = vec4(atmo(c, vW), 1.0);
}`

/* ---------------- sea ---------------- */
const S_FRAG = LOG_F + ATMO + /* glsl */`
varying vec3 vW;
void main(){
  #include <logdepthbuf_fragment>
  vec3 V = normalize(vW - cameraPosition);
  float w1 = sin(vW.x * .045 + uTime * .7) * sin(vW.z * .06 - uTime * .5) + sin(vW.x * .13 - uTime * 1.1 + vW.z * .09) * .5;
  vec3 N = normalize(vec3(w1 * .05, 1.0, w1 * .03));
  vec3 R = reflect(V, N);
  float fres = .02 + .98 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  float g = pow(max(dot(normalize(R.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 6.0);
  vec3 sky = mix(vec3(.04, .08, .1), uGlowCol, g * smoothstep(.25, 0.0, R.y));
  vec3 c = mix(vec3(.006, .012, .018), sky, fres);
  // city lights reflected as shimmering streaks near the shore
  float shore = exp(-max(${SEA_Z.toFixed(1)} - vW.z, 0.0) * .004);
  float streak = pow(h21(vec2(floor(vW.x / 6.0), floor(vW.z / 1.5 + uTime * 2.0))), 30.0);
  c += vec3(1.0, .65, .35) * streak * shore * 1.4;
  gl_FragColor = vec4(atmo(c, vW), 1.0);
}`

/* ---------------- sky ---------------- */
const SKY_FRAG = /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uGlowCol, uGlowDir, uFogCol; uniform float uTime;
varying vec3 vD;
float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5);
  float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float cfbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < 5; i++){ v += a * cn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return v; }
// streaky dusk clouds on a plane above the city: returns density 0..1
float clouds(vec3 d, float t){
  if (d.y < .005) return 0.0;
  vec2 uv = d.xz / (d.y + .06) * .55;
  uv = vec2(uv.x * .55, uv.y * 1.4);                       // stretched into long streaks
  float n = cfbm(uv + vec2(t * .004, t * .0015));
  float m = smoothstep(.48, .78, n) * smoothstep(.0, .12, d.y) * (1.0 - smoothstep(.55, .95, d.y));
  return m;
}

float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  #include <logdepthbuf_fragment>
  vec3 d = normalize(vD);
  float y = max(d.y, 0.0);
  vec3 top = vec3(.008, .012, .028), mid = vec3(.03, .085, .1);
  vec3 c = mix(mid, top, pow(y, .45));
  float g = pow(max(dot(normalize(d.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 2.2);
  c += uGlowCol * g * exp(-y * 9.0) * 1.15;                       // sunset glow band
  c += vec3(.9, .55, .3) * pow(max(dot(normalize(d.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 24.0) * exp(-y * 22.0) * .9;
  // clouds: lit orange-red from underneath toward the sunset glow, dusky violet-grey elsewhere
  float cd = clouds(d, uTime);
  float gl = pow(max(dot(normalize(d.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 1.6);
  vec3 cloudCol = mix(vec3(.05, .05, .08), vec3(.95, .32, .12), gl * exp(-y * 4.0)) + vec3(.4, .12, .05) * gl * exp(-y * 9.0);
  float edge = cfbm(d.xz / (d.y + .06) * 2.4) * .5 + .5;   // brighter rims
  c = mix(c, cloudCol * (.75 + edge * .5), cd * .92);
  c = mix(c, uFogCol * 1.2 + uGlowCol * g * .35, exp(-abs(d.y) * 26.0) * .8);   // haze on the horizon
  gl_FragColor = vec4(c, 1.0);
}`

/* ---------------- traffic (moving head/tail lights, all on the GPU) ---------------- */
const T_VERT = LOG_V + /* glsl */`
attribute vec4 car;  // axis, cross position, speed (signed), phase
uniform float uTime, uScale, uHalf, uSeaZ;
varying vec3 vC; varying float vA;
void main(){
  float s = mod(car.w + uTime * car.z, uHalf * 2.0) - uHalf;
  vec3 p = car.x < .5 ? vec3(s, 1.0, car.y) : vec3(car.y, 1.0, s);
  vA = step(uSeaZ + 30.0, p.z);
  vC = car.z > 0.0 ? vec3(1.6, .14, .06) : vec3(1.5, 1.35, 1.1);   // tail lights one way, headlights the other
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = 2.6 * uScale / max(-mv.z, 1.0);
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const T_FRAG = LOG_F + /* glsl */`
varying vec3 vC; varying float vA;
void main(){
  #include <logdepthbuf_fragment>
  if (vA < .5) discard;
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vC, smoothstep(.5, .1, d));
}`

/* ---------------- aviation lights on tall towers ---------------- */
const A_VERT = LOG_V + /* glsl */`
attribute float ph;
uniform float uTime, uScale;
varying float vB;
void main(){
  vB = step(.55, fract(uTime * .5 + ph));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = 7.0 * uScale / max(-mv.z, 1.0) + 1.5;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const A_FRAG = LOG_F + /* glsl */`
varying float vB;
void main(){
  #include <logdepthbuf_fragment>
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vec3(2.2, .12, .05) * (.15 + vB), smoothstep(.5, 0.0, d));
}`

function rand(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

// adds a box (walls + roof) to the arrays; a = (u along wall, isRoof, seed, height)
function addBox(P, N, A, I, x0, z0, x1, z1, h, seed, y0 = 0) {
  const walls = [
    [[x0, z1], [x1, z1], [0, 1]], [[x1, z1], [x1, z0], [1, 0]], [[x1, z0], [x0, z0], [0, -1]], [[x0, z0], [x0, z1], [-1, 0]],
  ]
  let u = 0
  for (const [a, b, n] of walls) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), base = P.length / 3
    P.push(a[0], y0, a[1], b[0], y0, b[1], b[0], h, b[1], a[0], h, a[1])
    for (let k = 0; k < 4; k++) N.push(n[0], 0, n[1])
    A.push(u, 0, seed, h, u + len, 0, seed, h, u + len, 0, seed, h, u, 0, seed, h)
    I.push(base, base + 1, base + 2, base, base + 2, base + 3)
    u += len
  }
  const base = P.length / 3
  P.push(x0, h, z1, x1, h, z1, x1, h, z0, x0, h, z0)
  for (let k = 0; k < 4; k++) { N.push(0, 1, 0); A.push(0, 1, seed, h) }
  I.push(base, base + 1, base + 2, base, base + 2, base + 3)
}

export function buildCity(scene) {
  const r = rand(20261219)
  const P = [], N = [], A = [], I = [], beacons = [], beaconPh = []
  const lotPad = 4
  for (let bx = -HALF; bx < HALF; bx += BLOCK) {
    for (let bz = -HALF; bz < HALF; bz += BLOCK) {
      const cx = bx + BLOCK / 2, cz = bz + BLOCK / 2
      if (bz < SEA_Z + 40) continue                              // the sea
      if (Math.abs(cx) < BLOCK && Math.abs(cz) < BLOCK) continue // the plaza around our tower
      const d = Math.hypot(cx, cz)
      const inner = BLOCK - ROAD
      const x0 = cx - inner / 2, z0 = cz - inner / 2
      // split the block into 1, 2 or 4 lots
      const split = r()
      const lots = split < .25 ? [[0, 0, 1, 1]] : split < .6 ? (r() < .5 ? [[0, 0, .5, 1], [.5, 0, 1, 1]] : [[0, 0, 1, .5], [0, .5, 1, 1]]) : [[0, 0, .5, .5], [.5, 0, 1, .5], [0, .5, .5, 1], [.5, .5, 1, 1]]
      for (const [u0, v0, u1, v1] of lots) {
        const lx0 = x0 + u0 * inner + lotPad, lx1 = x0 + u1 * inner - lotPad
        const lz0 = z0 + v0 * inner + lotPad, lz1 = z0 + v1 * inner - lotPad
        const shrink = r() * 6
        const near = Math.exp(-d / 1100)
        let h = 14 + (40 + 190 * near) * Math.pow(r(), 1.8)
        if (r() < .05 * near + .01) h = 150 + r() * 130                 // the occasional skyscraper
        if (d < 420) h = Math.min(h, 120 + d * .2)                        // keep the view from the roof open
        h = Math.round(h)
        const seed = r() * 100
        const ax0 = lx0 + shrink, ax1 = lx1 - shrink, az0 = lz0 + shrink, az1 = lz1 - shrink
        if (ax1 - ax0 < 8 || az1 - az0 < 8) continue
        addBox(P, N, A, I, ax0, az0, ax1, az1, h, seed)
        // setbacks and crowns on taller buildings
        if (h > 90 && r() < .6) {
          const k = (ax1 - ax0) * .2, hh = h + 10 + r() * 30
          addBox(P, N, A, I, ax0 + k, az0 + k, ax1 - k, az1 - k, hh, seed, h)
          h = hh
        }
        if (h > 140) { beacons.push((ax0 + ax1) / 2, h + 2, (az0 + az1) / 2); beaconPh.push(r()) }
      }
    }
  }
  // our tower
  const T = TOWER.size / 2
  addBox(P, N, A, I, -T, -T, T, T, TOWER.height, 42.7)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
  geo.setAttribute('a', new THREE.Float32BufferAttribute(A, 4))
  geo.setIndex(I)
  const bMat = new THREE.ShaderMaterial({ vertexShader: B_VERT, fragmentShader: B_FRAG, uniforms: ATM })
  const city = new THREE.Mesh(geo, bMat); city.frustumCulled = false
  scene.add(city)

  // ground
  const gMat = new THREE.ShaderMaterial({ vertexShader: G_VERT, fragmentShader: G_FRAG, uniforms: { ...ATM, uSeaZ: { value: SEA_Z }, uHalf: { value: HALF } } })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), gMat)
  const zMin = SEA_Z, zMax = HALF + 6000
  ground.scale.set(HALF * 2 + 12000, 1, zMax - zMin); ground.position.set(0, 0, (zMin + zMax) / 2)
  scene.add(ground)

  // sea
  const sMat = new THREE.ShaderMaterial({ vertexShader: G_VERT, fragmentShader: S_FRAG, uniforms: ATM })
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sMat)
  sea.scale.set(30000, 1, 14000); sea.position.set(0, -0.3, SEA_Z - 7000 + 1)
  scene.add(sea)

  // hills on the horizon (to the south, east and west)
  const hillPts = []
  for (let i = 0; i <= 160; i++) {
    const a = i / 160 * Math.PI * 2
    if (Math.sin(a) < -.25) { hillPts.push(null); continue }          // open to the sea in the north
    const n = Math.sin(a * 7) * .5 + Math.sin(a * 17 + 1) * .3 + Math.sin(a * 37) * .15
    hillPts.push([Math.cos(a) * 7600, 180 + n * 140, Math.sin(a) * 7600])
  }
  const hP = [], hI = []
  hillPts.forEach((p, i) => {
    const q = hillPts[i + 1]; if (!p || !q) return
    const b = hP.length / 3
    hP.push(p[0], 0, p[2], q[0], 0, q[2], q[0], q[1], q[2], p[0], p[1], p[2]); hI.push(b, b + 1, b + 2, b, b + 2, b + 3)
  })
  const hGeo = new THREE.BufferGeometry(); hGeo.setAttribute('position', new THREE.Float32BufferAttribute(hP, 3)); hGeo.setIndex(hI)
  hGeo.computeVertexNormals()
  const hills = new THREE.Mesh(hGeo, new THREE.MeshBasicMaterial({ color: 0x0a1216, side: THREE.DoubleSide, fog: true }))
  scene.add(hills)

  // sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(9500, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: ATM,
    vertexShader: LOG_V + `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
#include <logdepthbuf_vertex>
}`,
    fragmentShader: SKY_FRAG,
  }))
  sky.frustumCulled = false; sky.renderOrder = -1
  scene.add(sky)

  // stars: placed at random over the upper sky (each with its own size, brightness and twinkle)
  {
    const n = 2200, pos = new Float32Array(n * 3), st = new Float32Array(n * 3), v = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      do { v.set(Math.random() * 2 - 1, Math.random(), Math.random() * 2 - 1) } while (v.lengthSq() > 1 || v.lengthSq() < .01)
      v.normalize()
      if (v.y < .04) { i--; continue }
      v.multiplyScalar(9000); pos.set([v.x, v.y, v.z], i * 3)
      const b = Math.pow(Math.random(), 3)                  // mostly faint, a few bright
      st.set([.35 + b * 1.6, .7 + b * 2.4, Math.random() * 60], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('st', new THREE.BufferAttribute(st, 3))
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: ATM,
      vertexShader: LOG_V + `attribute vec3 st; varying float vB; varying vec3 vD;
void main(){
  vD = normalize(position);
  float tw = .75 + .25 * sin(uTime * (1.1 + fract(st.z) * 2.3) + st.z);
  vB = st.x * tw;
  gl_PointSize = st.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`.replace('void main', 'uniform float uTime;\nvoid main'),
      fragmentShader: LOG_F + `uniform vec3 uGlowDir; uniform float uTime; varying float vB; varying vec3 vD;
float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), b = fract(sin(dot(i + vec2(1, 0), vec2(127.1, 311.7))) * 43758.5);
  float c = fract(sin(dot(i + vec2(0, 1), vec2(127.1, 311.7))) * 43758.5), d = fract(sin(dot(i + vec2(1, 1), vec2(127.1, 311.7))) * 43758.5);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float cfbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < 5; i++){ v += a * cn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return v; }
// streaky dusk clouds on a plane above the city: returns density 0..1
float clouds(vec3 d, float t){
  if (d.y < .005) return 0.0;
  vec2 uv = d.xz / (d.y + .06) * .55;
  uv = vec2(uv.x * .55, uv.y * 1.4);                       // stretched into long streaks
  float n = cfbm(uv + vec2(t * .004, t * .0015));
  float m = smoothstep(.48, .78, n) * smoothstep(.0, .12, d.y) * (1.0 - smoothstep(.55, .95, d.y));
  return m;
}

void main(){
  #include <logdepthbuf_fragment>
  float d = length(gl_PointCoord - .5);
  float g = pow(max(dot(normalize(vD.xz + 1e-5), normalize(uGlowDir.xz)), 0.0), 2.0);
  float fade = smoothstep(.04, .3, vD.y) * (1.0 - g * smoothstep(.5, .0, vD.y) * .9);
  fade *= 1.0 - clouds(normalize(vD), uTime);
  gl_FragColor = vec4(vec3(.85, .9, 1.0) * vB * fade * smoothstep(.5, .1, d), 1.0);
}`,
    })
    const stars = new THREE.Points(g, m); stars.frustumCulled = false; stars.renderOrder = -1
    sky.add(stars)
  }

  // traffic
  const cars = []
  const lanes = [-6.5, -2.5, 2.5, 6.5]
  for (let c = -HALF; c <= HALF; c += BLOCK) {
    for (const axis of [0, 1]) {
      for (const lane of lanes) {
        const n = 6 + Math.floor(r() * 10)
        for (let k = 0; k < n; k++) {
          const sp = (9 + r() * 9) * (lane > 0 ? 1 : -1)
          cars.push(axis, c + lane, sp, r() * HALF * 2)
        }
      }
    }
  }
  const tGeo = new THREE.BufferGeometry()
  tGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cars.length / 4 * 3), 3))
  tGeo.setAttribute('car', new THREE.Float32BufferAttribute(cars, 4))
  const scaleU = { value: 800 }
  const tMat = new THREE.ShaderMaterial({ vertexShader: T_VERT, fragmentShader: T_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: ATM.uTime, uScale: scaleU, uHalf: { value: HALF }, uSeaZ: { value: SEA_Z } } })
  const traffic = new THREE.Points(tGeo, tMat); traffic.frustumCulled = false
  scene.add(traffic)

  // aviation beacons
  const aGeo = new THREE.BufferGeometry()
  aGeo.setAttribute('position', new THREE.Float32BufferAttribute(beacons, 3))
  aGeo.setAttribute('ph', new THREE.Float32BufferAttribute(beaconPh, 1))
  const aMat = new THREE.ShaderMaterial({ vertexShader: A_VERT, fragmentShader: A_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: ATM.uTime, uScale: scaleU } })
  const av = new THREE.Points(aGeo, aMat); av.frustumCulled = false
  scene.add(av)

  return {
    sky,
    update(camera) { sky.position.copy(camera.position); scaleU.value = innerHeight * 1.1 },
    stats: { towers: beaconPh.length, triangles: I.length / 3, cars: cars.length / 4 },
  }
}
