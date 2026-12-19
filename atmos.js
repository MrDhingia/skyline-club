// Party atmosphere on the terrace: slow, soft smoke rolling low over the gravel and hanging in the
// beams (red under the rig and by the neon wall, cool blue-grey out by the rail), plus glowing
// particles drifting up through the air, flaring on the kick drum.
import * as THREE from 'three'
import { RIG } from './lightrig.js'

const NOISE = /* glsl */`
float hn(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = .5; for (int i = 0; i < 5; i++){ v += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return v; }`

export function buildAtmos(root) {
  const U = { uTime: { value: 0 }, uBeat: { value: 0 }, uRig: { value: new THREE.Vector2(RIG.cx, RIG.cz) }, uScale: { value: 800 } }

  /* ---------- smoke: big soft billboards ---------- */
  const N = 90
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 2, 1, 3])
  const ctr = new Float32Array(N * 3), prm = new Float32Array(N * 3)
  for (let i = 0; i < N; i++) {
    let x, z, y, s
    if (i < 34) {            // hanging in the beams under the rig
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 15
      x = RIG.cx + Math.cos(a) * r; z = RIG.cz + Math.sin(a) * r; y = 1.5 + Math.random() * 7; s = 3 + Math.random() * 3.5
    } else {                 // rolling low over the whole terrace
      x = (Math.random() * 2 - 1) * 19; z = (Math.random() * 2 - 1) * 19; y = .5 + Math.random() * 1.6; s = 2.5 + Math.random() * 3
    }
    ctr.set([x, y, z], i * 3); prm.set([s, Math.random() * 100, Math.random() * 2 - 1], i * 3)
  }
  geo.setAttribute('ctr', new THREE.InstancedBufferAttribute(ctr, 3))
  geo.setAttribute('prm', new THREE.InstancedBufferAttribute(prm, 3))
  geo.instanceCount = N
  const smokeMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 ctr, prm;
uniform float uTime;
varying vec2 vUv; varying vec3 vW; varying float vSeed, vNear;
void main(){
  float s = prm.x, sd = prm.y;
  vec3 c = ctr;
  c.x += sin(uTime * .045 + sd) * 1.8 + uTime * .05 * prm.z;     // slow drift
  c.z += cos(uTime * .038 + sd * 1.3) * 1.8;
  c.x = mod(c.x + 21.0, 42.0) - 21.0;
  c.y += sin(uTime * .1 + sd) * .25;
  vec4 wc = modelMatrix * vec4(c, 1.0);
  vec4 mv = viewMatrix * wc;
  float ang = uTime * .03 * prm.z + sd;
  vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * position.xy;
  mv.xy += q * s;
  vUv = position.xy; vSeed = sd;
  vW = (inverse(viewMatrix) * mv).xyz;
  vNear = smoothstep(.6, 3.0, -mv.z);                             // fade cards right in front of the eye
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float uTime, uBeat; uniform vec2 uRig;
varying vec2 vUv; varying vec3 vW; varying float vSeed, vNear;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float r = length(vUv);
  float n = fbm(vUv * 1.6 + vSeed + vec2(uTime * .02, -uTime * .015));
  float a = smoothstep(1.0, .15, r) * smoothstep(.3, .75, n);
  a *= smoothstep(0.0, .7, vW.y - ${'320.0'});                    // soft where it meets the gravel
  a *= vNear;
  // light it: red under the rig and beside the neon wall, cool haze elsewhere
  float dRig = length(vW.xz - uRig);
  float rig = smoothstep(17.0, 3.0, dRig);
  float wall = smoothstep(6.0, 0.0, abs(vW.x - 16.0)) * step(abs(vW.z), 10.0);
  vec3 col = mix(vec3(.16, .2, .24), vec3(1.0, .12, .06), clamp(rig + wall * .8, 0.0, 1.0));
  col *= .55 + rig * (.6 + uBeat * .5);
  gl_FragColor = vec4(col, a * (.16 + rig * .08));
}`,
  })
  const smoke = new THREE.Mesh(geo, smokeMat); smoke.frustumCulled = false; smoke.renderOrder = 12
  root.add(smoke)

  /* ---------- floating glowing particles ---------- */
  const P = 1100
  const pg = new THREE.BufferGeometry()
  const pp = new Float32Array(P * 3), pd = new Float32Array(P * 4)
  for (let i = 0; i < P; i++) {
    const near = i < 650
    const a = Math.random() * Math.PI * 2, r = near ? Math.sqrt(Math.random()) * 16 : Math.random() * 21
    pp.set([near ? RIG.cx + Math.cos(a) * r : (Math.random() * 2 - 1) * 21, Math.random() * 14, near ? RIG.cz + Math.sin(a) * r : (Math.random() * 2 - 1) * 21], i * 3)
    pd.set([Math.random() * 100, .15 + Math.random() * .35, Math.random(), Math.random()], i * 4)  // seed, rise speed, size, colour
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
  pg.setAttribute('pd', new THREE.BufferAttribute(pd, 4))
  const partMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 pd;
uniform float uTime, uBeat, uScale; uniform vec2 uRig;
varying vec3 vC; varying float vA;
void main(){
  vec3 p = position;
  float sd = pd.x;
  p.y = mod(p.y + uTime * pd.y, 14.0);                              // rise, then wrap back to the floor
  p.x += sin(uTime * .3 + sd) * .8 + sin(uTime * .9 + sd * 3.0) * .15;
  p.z += cos(uTime * .27 + sd * 1.7) * .8;
  float rig = smoothstep(18.0, 2.0, length(p.xz - uRig));
  float tw = .55 + .45 * sin(uTime * (1.5 + pd.w * 2.5) + sd * 5.0);
  vA = tw * smoothstep(0.0, 1.0, p.y) * smoothstep(14.0, 11.0, p.y) * (.35 + rig * .65) * (1.0 + uBeat * .9);
  vC = pd.w < .7 ? vec3(1.0, .16, .06) : (pd.w < .92 ? vec3(1.0, .48, .2) : vec3(1.0, .85, .75));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = (.035 + pd.z * .05) * uScale / max(-mv.z, .3) + 1.0;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec3 vC; varying float vA;
void main(){
  #include <logdepthbuf_fragment>
  float d = length(gl_PointCoord - .5);
  float g = exp(-d * d * 28.0) + exp(-d * d * 7.0) * .25;
  gl_FragColor = vec4(vC * g * vA * 1.6, 1.0);
}`,
  })
  const parts = new THREE.Points(pg, partMat); parts.frustumCulled = false; parts.renderOrder = 13
  root.add(parts)

  return {
    update(t, beat) {
      U.uTime.value = t; U.uBeat.value = beat
      U.uScale.value = innerHeight * 1.1
    },
  }
}
