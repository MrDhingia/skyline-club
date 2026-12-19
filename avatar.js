// Visitors' avatars: six grown-up characters from "100Avatars" by Polygonal Mind, released into the public
// domain (CC0) as VRM files: Kate, Lydia and Erika for women, Kyle, Robert and Biz Dude for men. Each visitor
// gets one picked from their id, so everyone on the roof sees the same person. All are scaled to one height.
// Their idle, walk and dance are Idle_Loop, Walk_Loop and Dance_Loop from Quaternius's Universal Animation
// Library (CC0, models/cc0-moves.glb); retarget.js carries those onto any humanoid rig.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { sampleMotion, bobAt, RIG_UAL } from './retarget.js'
import { parseVRM, dressVRM, disposeVRM } from './vrm.js'

export const HEAD_TIME = { value: 0 }   // kept for players.js
export const AVATAR_HEIGHT = 1.75
export const CAST = {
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
  ready = get('./models/cc0-moves.glb').then(moves => {
    // body-frame motion of every clip, sampled once and then fitted to each avatar
    const clip = n => moves.animations.find(c => c.name === n)
    for (const [k, n] of [['idle', 'Idle_Loop'], ['walk', 'Walk_Loop'], ['dance', 'Dance_Loop']])
      MOTION[k] = sampleMotion(SkeletonUtils.clone(moves.scene), RIG_UAL, clip(n))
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
export const genderOf = name => CAST.f.includes(name) ? 'f' : 'm'
export function makeAvatar(gender, seed = Math.random() * 1e9, pick = '') {
  const known = [...CAST.f, ...CAST.m].includes(pick)
  const k = known ? genderOf(pick) : gender === 'f' ? 'f' : 'm', g = new THREE.Group()
  const name = known ? pick : CAST[k][Math.floor(seed) % CAST[k].length]
  g.userData = { dancing: Math.random() < .3, avatar: name }
  Promise.all([ready, fileOf(name)]).then(([, buf]) => parseVRM(buf.slice(0))).then(vrm => {
    if (g.userData.removed || g.userData.vrm) { disposeVRM(vrm); return }       // gone, or wearing their own VRM
    light(vrm, RIM[k])
    dressVRM(g, vrm, AVATAR_HEIGHT)
  }).catch(e => console.warn('[afterglow] avatar', name, e))
  return g
}

// full-length portraits for the avatar picker: each avatar posed in its idle, drawn once and handed back
export async function drawPortraits(w, h, each) {
  await ready
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setPixelRatio(1); r.setSize(w, h, false); r.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff2ee, 0x3a2430, 2.4))
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(1.5, 2.5, 4); scene.add(sun)
  const cam = new THREE.PerspectiveCamera(22, w / h, .1, 30); cam.position.set(0, .95, 5.6); cam.lookAt(0, .88, 0)
  try {
    for (const k of ['f', 'm']) for (const name of CAST[k]) {
      const vrm = await parseVRM((await fileOf(name)).slice(0)); light(vrm, RIM[k])
      const g = new THREE.Group(); g.userData = {}; dressVRM(g, vrm, AVATAR_HEIGHT)
      const u = g.userData; u.w.idle = 1; u.A.idle.time = .4; u.A.dance.time = 0
      animateAvatar(g, 1e-3, 0, false)
      scene.add(g); g.updateMatrixWorld(true); r.render(scene, cam); each(name, k, r.domElement)
      scene.remove(g); u.mixer.stopAllAction(); disposeVRM(vrm)
    }
  } finally { r.dispose(); r.forceContextLoss() }
}

// a gentle vibe on top of the idle, in time with the 118 bpm track: a nod on every beat, a slow sway and
// twist every two beats. VRM normalized bones start unrotated, so small turns about the body's axes are enough.
const _vq = new THREE.Quaternion(), _ax = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }
function vibe(u, k) {
  const H = u.vrm.humanoid, f = u.vrm.meta?.metaVersion === '0' ? -1 : 1      // VRM 0.x faces the other way
  u.vph ??= Math.random() * .3
  const ph = (performance.now() / 1000 + u.vph) * Math.PI * 2 * 118 / 60
  const nod = (1 - Math.cos(ph)) / 2, sway = Math.sin(ph / 2)
  u.vsave = new Map()
  const turn = (bone, axis, a) => {
    const n = H.getNormalizedBoneNode(bone); if (!n || !a) return
    if (!u.vsave.has(n)) u.vsave.set(n, n.quaternion.clone())
    n.quaternion.multiply(_vq.setFromAxisAngle(_ax[axis], a * k))
  }
  turn('neck', 'x', f * nod * .07); turn('head', 'x', f * nod * .09)
  turn('spine', 'z', sway * .045); turn('chest', 'z', -sway * .03); turn('head', 'z', sway * .04)
  turn('hips', 'y', sway * .07)
  turn('leftUpperArm', 'z', f * nod * .05); turn('rightUpperArm', 'z', -f * nod * .05)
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
  // undo last frame's vibe first: the mixer only rewrites a bone when its animated value changes
  if (u.vsave) { for (const [n, q] of u.vsave) n.quaternion.copy(q); u.vsave = null }
  u.mixer.update(dt)
  if (u.vrm && u.w.idle > .02) vibe(u, u.w.idle)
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
