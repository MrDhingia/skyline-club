// A huge light rig floating over the terrace with no supports: a shallow dish of ~2000 red bulbs in
// rings and radial rows, a dark core, and curtains of hair-thin red laser lines falling straight down,
// each ending in a bright dot on the gravel. Everything runs through one pattern function on the GPU:
// ripples, rotating spokes, spirals, twinkle and full flashes on the kick drum.
import * as THREE from 'three'

export const RIG = { cx: -1.5, cz: 0, h: 13.5, R0: 3.4, DR: .52, RINGS: 29, SPOKES: 72, curve: .011 }

// shared pattern: ring index, spoke index -> 0..1
export const PATTERN = /* glsl */`
uniform float uRigTime, uBeat;
float rh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float patN(int i, float ring, float spoke, float t){
  float a = spoke / ${RIG.SPOKES.toFixed(1)} * 6.2831853;
  if (i == 0) return smoothstep(.55, 1.0, sin(ring * .5 - t * 3.2));                       // ripples outward
  if (i == 1) return smoothstep(.8, 1.0, cos(a * 6.0 - t * 1.4));                            // rotating spokes
  if (i == 2) return smoothstep(.75, 1.0, sin(a * 3.0 + ring * .32 - t * 2.6));              // spiral
  if (i == 3) return step(.8, rh(vec2(ring, spoke) + floor(t * 7.0)));                       // twinkle
  return .15 + .85 * uBeat;                                                                  // flash on the beat
}
float pattern(float ring, float spoke){
  float t = uRigTime;
  float m = mod(t / 9.0, 5.0);
  int i = int(floor(m)); int j = i == 4 ? 0 : i + 1;
  float f = smoothstep(.82, 1.0, fract(m));
  float v = mix(patN(i, ring, spoke, t), patN(j, ring, spoke, t), f);
  return clamp(v + uBeat * .25, 0.0, 1.0);
}`

export function buildRig(root, opts) {
  const { cx, cz, h, R0, DR, RINGS, SPOKES, curve } = RIG
  const U = { uRigTime: { value: 0 }, uBeat: { value: 0 }, uPx: { value: .001 } }
  const yAt = r => h - r * r * curve
  const group = new THREE.Group(); group.position.set(cx, 0, cz); root.add(group)
  const float = new THREE.Group(); group.add(float)   // the dish hovers; the beams stay anchored to the floor

  /* bulbs */
  const n = RINGS * SPOKES
  const bulbGeo = new THREE.SphereGeometry(.085, 8, 6)
  const bulbs = new THREE.InstancedMesh(bulbGeo, null, n)
  const idx = new Float32Array(n * 2), m = new THREE.Matrix4()
  let k = 0
  for (let ri = 0; ri < RINGS; ri++) {
    const r = R0 + ri * DR
    for (let si = 0; si < SPOKES; si++, k++) {
      const a = si / SPOKES * Math.PI * 2
      m.makeTranslation(Math.cos(a) * r, yAt(r), Math.sin(a) * r)
      bulbs.setMatrixAt(k, m); idx[k * 2] = ri; idx[k * 2 + 1] = si
    }
  }
  bulbGeo.setAttribute('rs', new THREE.InstancedBufferAttribute(idx, 2))
  bulbs.material = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 rs;
${PATTERN}
varying float vI;
void main(){
  vI = .12 + .88 * pattern(rs.x, rs.y);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying float vI;
void main(){
  #include <logdepthbuf_fragment>
  gl_FragColor = vec4(mix(vec3(.12, .006, .003), vec3(2.4, .16, .05), vI) * (.35 + vI * 1.3), 1.0);
}`,
  })
  bulbs.frustumCulled = false
  float.add(bulbs)

  /* dark dish behind the bulbs and the dark core, so it reads as one floating object */
  const dishPts = []
  for (let i = 0; i <= 24; i++) { const r = i / 24 * (R0 + RINGS * DR + .4); dishPts.push(new THREE.Vector2(r, yAt(r) + .22)) }
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 96), new THREE.MeshStandardMaterial({ color: 0x080606, roughness: .6, metalness: .5, side: THREE.DoubleSide }))
  float.add(dish)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(R0 - .25, R0 - .6, .5, 64), new THREE.MeshStandardMaterial({ color: 0x030303, roughness: .4, metalness: .8 }))
  core.position.y = h - .05; float.add(core)
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x110000, emissive: 0xff2a12, emissiveIntensity: 2.2 })
  const rimR = R0 + RINGS * DR + .2
  const rim = new THREE.Mesh(new THREE.TorusGeometry(rimR, .045, 8, 160), rimMat); rim.rotation.x = Math.PI / 2; rim.position.y = yAt(rimR); float.add(rim)
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(R0 - .3, .04, 8, 96), rimMat); coreRing.rotation.x = Math.PI / 2; coreRing.position.y = h - .3; float.add(coreRing)

  /* laser lines: curtains under the dish */
  const lines = []
  // fewer beams: every 4th ring, every 3rd bulb round it, staggered ring to ring
  for (let ri = 0; ri < RINGS; ri += 4) for (let si = (ri / 4) % 3; si < SPOKES; si += 3) lines.push([ri, si])
  const L = lines.length
  const lgeo = new THREE.InstancedBufferGeometry()
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3))
  lgeo.setIndex([0, 1, 2, 2, 1, 3])
  const top = new Float32Array(L * 3), rs = new Float32Array(L * 2)
  lines.forEach(([ri, si], i) => {
    const r = R0 + ri * DR, a = si / SPOKES * Math.PI * 2
    top.set([Math.cos(a) * r, yAt(r) - .08, Math.sin(a) * r], i * 3); rs.set([ri, si], i * 2)
  })
  lgeo.setAttribute('top', new THREE.InstancedBufferAttribute(top, 3))
  lgeo.setAttribute('rs', new THREE.InstancedBufferAttribute(rs, 2))
  lgeo.instanceCount = L
  const lmat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec3 top; attribute vec2 rs;
uniform float uPx;
${PATTERN}
varying vec2 vUv; varying float vI; varying float vW;
void main(){
  vec3 bottom = vec3(top.x, .02, top.z);
  vec3 p = mix(bottom, top, position.y);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vec3 toCam = cameraPosition - wp.xyz;
  float dist = length(toCam);
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
  float w = max(.012, uPx * dist * 1.1);           // hair-thin, but never thinner than ~1 pixel
  vW = .012 / w;                                    // fade lines that had to be widened (far away)
  wp.xyz += side * position.x * w * 1.8;
  vUv = position.xy;
  vI = pattern(rs.x, rs.y);
  gl_Position = projectionMatrix * viewMatrix * wp;
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying vec2 vUv; varying float vI; varying float vW;
void main(){
  #include <logdepthbuf_fragment>
  float x = abs(vUv.x);
  float core = exp(-x * x * 60.0), halo = exp(-x * x * 6.0);
  float along = .55 + .45 * smoothstep(0.0, .25, vUv.y);        // a touch dimmer near the floor
  vec3 c = vec3(1.9, .1, .04) * core + vec3(.35, .005, .002) * halo;
  c += vec3(1.0, .35, .25) * core * core * .35;                       // white-hot centre
  float a = (.03 + vI * .75) * along * mix(.45, 1.0, clamp(vW, 0.0, 1.0));
  gl_FragColor = vec4(c * a, 1.0);
}`,
  })
  const laser = new THREE.Mesh(lgeo, lmat); laser.frustumCulled = false; laser.renderOrder = 11
  group.add(laser)

  /* bright dots where the lines hit the floor */
  const dgeo = new THREE.BufferGeometry()
  const dpos = new Float32Array(L * 3); lines.forEach((_, i) => dpos.set([top[i * 3], .06, top[i * 3 + 2]], i * 3))
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3))
  dgeo.setAttribute('rs', new THREE.BufferAttribute(rs, 2))
  const dmat = new THREE.ShaderMaterial({
    uniforms: { ...U, uScale: { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 rs; uniform float uScale;
${PATTERN}
varying float vI;
void main(){
  vI = pattern(rs.x, rs.y);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = (.12 + .1 * vI) * uScale / max(-mv.z, .5) + 1.5;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`,
    fragmentShader: /* glsl */`
#include <common>
#include <logdepthbuf_pars_fragment>
varying float vI;
void main(){
  #include <logdepthbuf_fragment>
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vec3(2.2, .2, .08) * (.06 + vI) * smoothstep(.5, .05, d), 1.0);
}`,
  })
  const dots = new THREE.Points(dgeo, dmat); dots.frustumCulled = false
  group.add(dots)

  /* the gravel glows red around each dot and under the whole rig */
  if (opts.floorMaterial) {
    const fm = opts.floorMaterial
    fm.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U, { uRigC: { value: new THREE.Vector3(cx, 0, cz) } })
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRigW;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRigW = (modelMatrix * vec4(transformed, 1.0)).xyz;')
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRigW;\nuniform vec3 uRigC;\n${PATTERN}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec2 d = vRigW.xz - uRigC.xz;
  float r = length(d), ang = atan(d.y, d.x); if (ang < 0.0) ang += 6.2831853;
  float ring = (r - ${R0.toFixed(2)}) / ${DR.toFixed(3)}, spoke = ang / 6.2831853 * ${SPOKES.toFixed(1)};
  float glow = 0.0;
  for (int dr = -1; dr <= 1; dr++) {
    float rb = floor(ring / 4.0 + .5) * 4.0 + float(dr) * 4.0;
    if (rb < 0.0 || rb > ${(RINGS - 1).toFixed(1)}) continue;
    float off = mod(rb / 4.0, 3.0);
    float sb = floor((spoke - off) / 3.0 + .5) * 3.0 + off;
    float rr = ${R0.toFixed(2)} + rb * ${DR.toFixed(3)}, aa = sb / ${SPOKES.toFixed(1)} * 6.2831853;
    vec2 q = vec2(cos(aa), sin(aa)) * rr;
    float dd = length(d - q);
    glow += exp(-dd * dd * 9.0) * (.05 + pattern(rb, mod(sb, ${SPOKES.toFixed(1)})));
  }
  float under = smoothstep(${(R0 + RINGS * DR + 2).toFixed(1)}, 0.0, r);
  totalEmissiveRadiance += vec3(1.0, .05, .02) * (glow * .7 + under * (.03 + uBeat * .05));
}`)
    }
    fm.needsUpdate = true
  }

  return {
    group,
    update(t, beat, camera) {
      U.uRigTime.value = t; U.uBeat.value = beat
      U.uPx.value = 2 * Math.tan(camera.fov * Math.PI / 360) / innerHeight
      dmat.uniforms.uScale.value = innerHeight * 1.1
      rimMat.emissiveIntensity = 2.2 + beat * 2
      float.position.y = Math.sin(t * .35) * .12                // a slow float, it hovers
    },
  }
}
