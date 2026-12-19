// Visitors' avatars: six grown-up characters from "100Avatars" by Polygonal Mind, released into the public
// domain (CC0) as VRM files: Kate, Lydia and Erika for women, Kyle, Robert and Biz Dude for men. Each visitor
// gets one picked from their id, so everyone on the roof sees the same person. All are scaled to one height.
// Their idle and walk come from Quaternius's CC0 "Casual Character" and the dance is "Dance_Loop" from his
// Universal Animation Library (CC0); retarget.js carries those onto any humanoid rig.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { sampleMotion, bobAt, RIG_CC0, RIG_UAL } from './retarget.js'
import { parseVRM, dressVRM, disposeVRM } from './vrm.js'

export const HEAD_TIME = { value: 0 }   // kept for players.js
export const AVATAR_HEIGHT = 1.75
const CAST = {
  f: ['kate', 'lydia', 'erika'],
  m: ['kyle', 'robert', 'bizdude'],
}
const RIM = { f: 0xff3d9a, m: 0x3d7bff }

const MOTION = {}, FILES = new Map()
let ready = null
export function loadAvatars() {
  if (ready) return ready
  const loader = new GLTFLoader()
  const get = url => new Promise((res, rej) => loader.load(url, res, undefined, rej))
  // start fetching the avatar files now; each is parsed per visitor
  for (const n of [...CAST.f, ...CAST.m]) fileOf(n)
  ready = Promise.all([get('./models/cc0-man.glb'), get('./models/cc0-dance.glb')]).then(([man, dance]) => {
    const clip = n => man.animations.find(c => c.name.endsWith('|' + n))
    // body-frame motion of every clip, sampled once and then fitted to each avatar
    MOTION.idle = sampleMotion(SkeletonUtils.clone(man.scene), RIG_CC0, clip('Idle_Neutral') || clip('Idle'))
    MOTION.walk = sampleMotion(SkeletonUtils.clone(man.scene), RIG_CC0, clip('Walk'))
    MOTION.dance = sampleMotion(dance.scene, RIG_UAL, dance.animations.find(c => c.name === 'Dance_Loop'))
  })
  return ready
}
const fileOf = n => {
  if (!FILES.has(n)) FILES.set(n, fetch(`./models/cc0-${n}.vrm`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer() }))
  return FILES.get(n)
}
export const motions = () => MOTION

// lift the toon shading for the dark party lighting and add the soft pink / blue edge glow
function light(vrm, rim) {
  vrm.scene.traverse(o => {
    if (!o.isMesh) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.isMToonMaterial) continue
      m.shadeColorFactor?.lerp(m.color, .55)
      if (m.map && m.emissive) { m.emissiveMap = m.map; m.emissive.setScalar(1); m.emissiveIntensity = .38 }
      m.parametricRimColorFactor?.set(rim)
      m.parametricRimFresnelPowerFactor = 2.6; m.parametricRimLiftFactor = .02
      m.needsUpdate = true
    }
  })
}

// a visitor's body: an empty group at once, dressed with their avatar as soon as it's parsed
export function makeAvatar(gender, seed = Math.random() * 1e9) {
  const g = new THREE.Group(), k = gender === 'f' ? 'f' : 'm'
  const name = CAST[k][Math.floor(seed) % CAST[k].length]
  g.userData = { dancing: Math.random() < .6, avatar: name }
  Promise.all([ready, fileOf(name)]).then(([, buf]) => parseVRM(buf.slice(0))).then(vrm => {
    if (g.userData.removed || g.userData.vrm) { disposeVRM(vrm); return }       // gone, or wearing their own VRM
    light(vrm, RIM[k])
    dressVRM(g, vrm, AVATAR_HEIGHT)
  }).catch(e => console.warn('[afterglow] avatar', name, e))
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
  u.vrm?.update(dt)                                        // copy the posed normalized bones onto the real ones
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
