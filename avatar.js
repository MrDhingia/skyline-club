// Visitors as rigged 3D characters with their own animations. Both models are by Quaternius, released into the
// public domain (CC0): "Casual Character" (man) and "Animated Woman", via poly.pizza. They share one skeleton and
// come with idle and walk clips. The dance is "Dance_Loop" from Quaternius's Universal Animation Library (CC0),
// carried onto these rigs by retarget.js.
// Clothes keep a dimmed version of their own colours, with a soft edge glow: pink for female, blue for male.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { sampleMotion, applyMotion, bindRig, bobAt, RIG_CC0, RIG_UAL } from './retarget.js'

export const HEAD_TIME = { value: 0 }   // kept for players.js

function dressed(src, rim, strength) {
  const m = new THREE.MeshStandardMaterial({ color: src.color.clone().multiplyScalar(.62), roughness: .7, metalness: .05 })
  m.onBeforeCompile = sh => {
    sh.uniforms.uRim = { value: new THREE.Color(rim) }
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { float fr = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.5);
        totalEmissiveRadiance += uRim * fr * ${strength.toFixed(2)}; }`)
  }
  return m
}

const SRC = {}, MOTION = {}
let ready = null
export function loadAvatars() {
  if (ready) return ready
  const loader = new GLTFLoader()
  const get = url => new Promise((res, rej) => loader.load(url, res, undefined, rej))
  ready = Promise.all([get('./models/cc0-man.glb'), get('./models/cc0-woman.glb'), get('./models/cc0-dance.glb')]).then(([man, woman, dance]) => {
    const prep = (gltf, height, rim) => {
      const root = gltf.scene, cache = new Map()
      root.traverse(o => {
        if (!o.isMesh) return
        o.frustumCulled = false
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        const out = mats.map(mt => { if (!cache.has(mt)) cache.set(mt, dressed(mt, rim, .32)); return cache.get(mt) })
        o.material = Array.isArray(o.material) ? out : out[0]
      })
      root.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(root, true), s = height / (box.max.y - box.min.y)
      const clip = n => gltf.animations.find(c => c.name.endsWith('|' + n))
      return { root, scale: s, minY: box.min.y * s, clips: { idle: clip('Idle_Neutral') || clip('Idle'), walk: clip('Walk') } }
    }
    SRC.m = prep(man, 1.78, 0x3d7bff)
    SRC.f = prep(woman, 1.68, 0xff3d9a)
    // body-frame motion of every clip, sampled once: the dance comes from the CC0 animation library's rig
    MOTION.dance = sampleMotion(dance.scene, RIG_UAL, dance.animations.find(c => c.name === 'Dance_Loop'))
    MOTION.idle = sampleMotion(SkeletonUtils.clone(SRC.m.root), RIG_CC0, SRC.m.clips.idle)
    MOTION.walk = sampleMotion(SkeletonUtils.clone(SRC.m.root), RIG_CC0, SRC.m.clips.walk)
    for (const k of ['m', 'f']) SRC[k].clips.dance = applyMotion(bindRig(SRC[k].root, RIG_CC0), MOTION.dance)
  })
  return ready
}
// sampled idle / walk / dance, for carrying onto uploaded VRM avatars (vrm.js)
export const motions = () => MOTION

export function makeAvatar(gender) {
  const src = SRC[gender === 'f' ? 'f' : 'm']
  const g = new THREE.Group()
  if (!src) return g                                       // models not loaded yet
  const model = SkeletonUtils.clone(src.root)
  model.scale.multiplyScalar(src.scale); model.position.y = -src.minY
  model.rotation.y = Math.PI                                // the files face the other way
  g.add(model)
  const mixer = new THREE.AnimationMixer(model)
  const A = {}
  for (const k of ['idle', 'walk', 'dance']) { A[k] = mixer.clipAction(src.clips[k]); A[k].play(); A[k].setEffectiveWeight(0) }
  A.idle.time = Math.random() * src.clips.idle.duration
  A.dance.time = Math.random() * src.clips.dance.duration
  A.dance.timeScale = .92 + Math.random() * .16
  g.userData = { mixer, A, model, baseY: model.position.y, w: { idle: 1, walk: 0, dance: 0 }, dancing: Math.random() < .6 }
  return g
}

// blend idle / walk / dance by how fast the figure is moving and whether it's dancing when it stands
export function animateAvatar(g, dt, walk, dance) {
  const u = g.userData; if (!u.mixer) return
  const standDance = dance ?? u.dancing
  const k = 1 - Math.exp(-dt * 6), still = 1 - walk
  u.w.walk += (walk - u.w.walk) * k
  u.w.dance += ((standDance ? still : 0) - u.w.dance) * k
  u.w.idle += ((standDance ? 0 : still) - u.w.idle) * k
  for (const n of ['idle', 'walk', 'dance']) u.A[n].setEffectiveWeight(u.w[n])
  u.A.walk.timeScale = .7 + walk * .6
  u.mixer.update(dt)
  // the dance's hip bounce (stored as a fraction of hip height) moves the whole figure, so feet stay planted
  u.model.position.y = u.baseY + bobAt(u.A.dance.getClip(), u.A.dance.time) * u.w.dance * u.model.scale.y
  u.vrm?.update(dt)                                        // VRM: copy the posed normalized bones onto the real ones
}

// soft round contact shadow to sit a figure on the ground
let SHADOW
export function blobShadow(size = .9) {
  if (!SHADOW) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.55, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64)
    SHADOW = { geo: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }) }
  }
  const m = new THREE.Mesh(SHADOW.geo, SHADOW.mat); m.scale.set(size, 1, size); m.position.y = .035; m.renderOrder = 1; m.userData.shared = true
  return m
}
