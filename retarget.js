// Carry an animation from one humanoid skeleton to another, whatever their bone names or rest poses.
// Each rig is described by which of its nodes play which humanoid part. A source clip is sampled frame by
// frame and turned into "which way does each limb point" in a shared body frame (x = the character's left,
// y = up, z = forward); a target rig is then posed so its limbs point the same way, keeping its own
// proportions. The hips' up-and-down bounce travels as a fraction of hip height.
import * as THREE from 'three'

export const HUMAN = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head',
  'leftShoulder', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightShoulder', 'rightUpperArm', 'rightLowerArm', 'rightHand',
  'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot']
const PARENT = { spine: 'hips', chest: 'spine', upperChest: 'chest', neck: 'upperChest', head: 'neck',
  leftShoulder: 'upperChest', leftUpperArm: 'leftShoulder', leftLowerArm: 'leftUpperArm', leftHand: 'leftLowerArm',
  rightShoulder: 'upperChest', rightUpperArm: 'rightShoulder', rightLowerArm: 'rightUpperArm', rightHand: 'rightLowerArm',
  leftUpperLeg: 'hips', leftLowerLeg: 'leftUpperLeg', leftFoot: 'leftLowerLeg', rightUpperLeg: 'hips', rightLowerLeg: 'rightUpperLeg', rightFoot: 'rightLowerLeg' }

// rig descriptions by node name: humanoid part -> [node, node it points at (null: follow its whole rotation)]
const mirror = m => Object.fromEntries(Object.entries(m).flatMap(([k, v]) => [[k, v]]))
export const RIG_CC0 = {           // Quaternius "Ultimate Modular" characters (three.js drops the dots: UpperArm.L -> UpperArmL)
  hips: 'Body', left: 'UpperLegL', right: 'UpperLegR', up: 'Chest',
  parts: mirror({ spine: ['Abdomen', 'Torso'], chest: ['Torso', 'Chest'], upperChest: ['Chest', 'Neck'], neck: ['Neck', 'Head'], head: ['Head', null],
    leftShoulder: ['ShoulderL', 'UpperArmL'], leftUpperArm: ['UpperArmL', 'LowerArmL'], leftLowerArm: ['LowerArmL', 'WristL'], leftHand: ['WristL', null],
    rightShoulder: ['ShoulderR', 'UpperArmR'], rightUpperArm: ['UpperArmR', 'LowerArmR'], rightLowerArm: ['LowerArmR', 'WristR'], rightHand: ['WristR', null],
    leftUpperLeg: ['UpperLegL', 'LowerLegL'], leftLowerLeg: ['LowerLegL', 'LowerLegL_end'], rightUpperLeg: ['UpperLegR', 'LowerLegR'], rightLowerLeg: ['LowerLegR', 'LowerLegR_end'] }),
  // their feet are separate (IK) bones: as a target, glue each to the end of its lower leg
  feet: [['FootL', 'LowerLegL', 'LowerLegL_end'], ['FootR', 'LowerLegR', 'LowerLegR_end']],
}
export const RIG_MIXAMO = {        // Mixamo-rigged models (three.js drops the colon: mixamorig:Hips -> mixamorigHips)
  hips: 'mixamorigHips', left: 'mixamorigLeftUpLeg', right: 'mixamorigRightUpLeg', up: 'mixamorigSpine2',
  parts: Object.fromEntries(Object.entries({ spine: ['Spine', 'Spine1'], chest: ['Spine1', 'Spine2'], upperChest: ['Spine2', 'Neck'], neck: ['Neck', 'Head'], head: ['Head', 'HeadTop_End'],
    leftShoulder: ['LeftShoulder', 'LeftArm'], leftUpperArm: ['LeftArm', 'LeftForeArm'], leftLowerArm: ['LeftForeArm', 'LeftHand'], leftHand: ['LeftHand', null],
    rightShoulder: ['RightShoulder', 'RightArm'], rightUpperArm: ['RightArm', 'RightForeArm'], rightLowerArm: ['RightForeArm', 'RightHand'], rightHand: ['RightHand', null],
    leftUpperLeg: ['LeftUpLeg', 'LeftLeg'], leftLowerLeg: ['LeftLeg', 'LeftFoot'], leftFoot: ['LeftFoot', 'LeftToeBase'],
    rightUpperLeg: ['RightUpLeg', 'RightLeg'], rightLowerLeg: ['RightLeg', 'RightFoot'], rightFoot: ['RightFoot', 'RightToeBase'] })
    .map(([k, [a, b]]) => [k, ['mixamorig' + a, b && 'mixamorig' + b]])),
}
export const RIG_UAL = {           // Quaternius Universal Animation Library (Unreal-style names)
  hips: 'pelvis', left: 'thigh_l', right: 'thigh_r', up: 'spine_03',
  parts: { spine: ['spine_01', 'spine_02'], chest: ['spine_02', 'spine_03'], upperChest: ['spine_03', 'neck_01'], neck: ['neck_01', 'Head'], head: ['Head', null],
    leftShoulder: ['clavicle_l', 'upperarm_l'], leftUpperArm: ['upperarm_l', 'lowerarm_l'], leftLowerArm: ['lowerarm_l', 'hand_l'], leftHand: ['hand_l', null],
    rightShoulder: ['clavicle_r', 'upperarm_r'], rightUpperArm: ['upperarm_r', 'lowerarm_r'], rightLowerArm: ['lowerarm_r', 'hand_r'], rightHand: ['hand_r', null],
    leftUpperLeg: ['thigh_l', 'calf_l'], leftLowerLeg: ['calf_l', 'foot_l'], leftFoot: ['foot_l', 'ball_l'],
    rightUpperLeg: ['thigh_r', 'calf_r'], rightLowerLeg: ['calf_r', 'foot_r'], rightFoot: ['foot_r', 'ball_r'] },
}

// bind a description to an actual model: returns lookups of real nodes
function bindByName(root, desc) {
  const by = {}; root.traverse(o => { by[o.name] ??= o })
  const parts = {}
  for (const [h, [a, b]] of Object.entries(desc.parts)) if (by[a] && (b === null || by[b])) parts[h] = [by[a], b ? by[b] : null]
  return { root, hips: by[desc.hips], left: by[desc.left], right: by[desc.right], up: by[desc.up], parts,
    feet: (desc.feet || []).map(f => f.map(n => by[n])).filter(f => f.every(Boolean)) }
}
// a VRM's normalized humanoid as a rig
export function bindVRM(vrm) {
  const N = h => vrm.humanoid.getNormalizedBoneNode(h)
  const next = { spine: ['chest'], chest: ['upperChest', 'neck'], upperChest: ['neck'], neck: ['head'], leftShoulder: ['leftUpperArm'], leftUpperArm: ['leftLowerArm'],
    leftLowerArm: ['leftHand'], rightShoulder: ['rightUpperArm'], rightUpperArm: ['rightLowerArm'], rightLowerArm: ['rightHand'], leftUpperLeg: ['leftLowerLeg'],
    leftLowerLeg: ['leftFoot'], leftFoot: ['leftToes'], rightUpperLeg: ['rightLowerLeg'], rightLowerLeg: ['rightFoot'], rightFoot: ['rightToes'] }
  const parts = {}
  for (const h of HUMAN.slice(1)) {
    if (!N(h)) continue
    const tip = (next[h] || []).map(N).find(Boolean) || null
    if (next[h] && !tip && h.endsWith('Foot')) continue           // no toes: leave the foot following the leg
    parts[h] = [N(h), tip]
  }
  return { root: vrm.scene, hips: N('hips'), left: N('leftUpperLeg'), right: N('rightUpperLeg'), up: N('upperChest') || N('chest'), parts, feet: [] }
}
export const bindRig = (root, desc) => bindByName(root, desc)

/* ---------- helpers: everything is measured relative to the rig's root object ---------- */
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion()
function space(rig) {
  rig.root.updateWorldMatrix(true, true)              // parents too: a figure already placed in the world
  const inv = rig.root.matrixWorld.clone().invert(), rq = rig.root.getWorldQuaternion(Q()).invert()
  return { P: o => o.getWorldPosition(V()).applyMatrix4(inv), R: o => rq.clone().multiply(o.getWorldQuaternion(Q())), M: o => inv.clone().multiply(o.matrixWorld) }
}
function bodyFrame(rig, S) {
  const left = S.P(rig.left).sub(S.P(rig.right)).normalize()
  const up = S.P(rig.up).sub(S.P(rig.hips)); up.addScaledVector(left, -up.dot(left)).normalize()
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, V().crossVectors(left, up)))
}

// sample a clip on a source rig into body-frame motion
export function sampleMotion(sourceRoot, desc, clip, fps = 30) {
  const rig = bindByName(sourceRoot, desc)
  const mixer = new THREE.AnimationMixer(sourceRoot)
  let S = space(rig)
  const C = bodyFrame(rig, S).invert()                       // source root space -> body frame
  const restR = {}; for (const [h, [a]] of Object.entries(rig.parts)) restR[h] = C.clone().multiply(S.R(a))
  const hip0 = S.P(rig.hips).applyQuaternion(C).y
  const act = mixer.clipAction(clip); act.play()
  const n = Math.max(2, Math.round(clip.duration * fps) + 1), frames = [], times = new Float32Array(n), bob = new Float32Array(n)
  for (let f = 0; f < n; f++) {
    const t = Math.min(clip.duration, f / fps); times[f] = t
    mixer.setTime(t); S = space(rig)
    const fr = { hips: C.clone().multiply(bodyFrame(rig, S)), dir: {}, full: {} }
    for (const [h, [a, b]] of Object.entries(rig.parts)) {
      if (b) fr.dir[h] = S.P(b).sub(S.P(a)).applyQuaternion(C).normalize()
      else fr.full[h] = C.clone().multiply(S.R(a)).multiply(restR[h].clone().invert())    // world-space turn since rest
    }
    bob[f] = S.P(rig.hips).applyQuaternion(C).y / hip0 - 1
    frames.push(fr)
  }
  act.stop(); mixer.uncacheRoot(sourceRoot)
  return { name: clip.name, duration: clip.duration, times, frames, bob }
}

// pose a target rig with sampled motion: returns an AnimationClip for the target (plus clip.userData.bob)
export function applyMotion(rig, motion) {
  const S = space(rig)
  const F = bodyFrame(rig, S), Fi = F.clone().invert()
  const restR = new Map(), restL = new Map()
  const nodes = []; rig.hips.traverse(o => { nodes.push(o); restR.set(o, S.R(o)); restL.set(o, { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }) })
  const baseR = S.R(rig.hips.parent), baseM = S.M(rig.hips.parent)
  const human = new Map(); for (const [h, [a, b]] of Object.entries(rig.parts)) human.set(a, { h, restDir: b ? S.P(b).sub(S.P(a)).applyQuaternion(Fi).normalize() : null })
  human.set(rig.hips, { h: 'hips' })
  const present = h => h === 'hips' || !!rig.parts[h]
  const feet = rig.feet.map(([foot, leg, end]) => {
    const legR = S.R(leg), off = S.P(foot).sub(S.P(end)).applyQuaternion(legR.clone().invert())
    return { foot, leg, end, off, rel: legR.clone().invert().multiply(S.R(foot)), parentM: S.M(foot.parent), scale: foot.getWorldScale(V()) }
  })
  const n = motion.times.length
  const out = new Map(); const want = [...human.keys()].filter(o => nodes.includes(o))
  for (const o of want) out.set(o, new Float32Array(n * 4))
  const footOut = feet.map(() => ({ q: new Float32Array(n * 4), p: new Float32Array(n * 3) }))
  for (let f = 0; f < n; f++) {
    const fr = motion.frames[f], D = { hips: fr.hips }
    const W = new Map(), M = new Map()
    for (const o of nodes) {
      const pW = o === rig.hips ? baseR : W.get(o.parent), pM = o === rig.hips ? baseM : M.get(o.parent)
      const hm = human.get(o); let w
      if (hm) {
        const h = hm.h
        let p = PARENT[h]; while (p && !present(p)) p = PARENT[p]
        const Dp = p ? D[p] : Q()
        let d
        if (h === 'hips') d = fr.hips
        else if (hm.restDir && fr.dir[h]) d = Q().setFromUnitVectors(hm.restDir.clone().applyQuaternion(Dp), fr.dir[h]).multiply(Dp)
        else if (fr.full[h]) d = fr.full[h].clone()
        else d = Dp.clone()
        D[h] = d
        w = F.clone().multiply(d).multiply(Fi).multiply(restR.get(o))
      } else w = pW.clone().multiply(restL.get(o).q)
      W.set(o, w)
      const local = pW.clone().invert().multiply(w).normalize()
      if (out.has(o)) local.toArray(out.get(o), f * 4)
      const r = restL.get(o)
      M.set(o, pM.clone().multiply(new THREE.Matrix4().compose(r.p, local, r.s)))
    }
    feet.forEach((ft, i) => {
      const legW = W.get(ft.leg), endP = V().setFromMatrixPosition(M.get(ft.end))
      const pos = endP.add(ft.off.clone().applyQuaternion(legW)), rot = legW.clone().multiply(ft.rel)
      const local = ft.parentM.clone().invert().multiply(new THREE.Matrix4().compose(pos, rot, ft.scale))
      const lp = V(), lq = Q(), ls = V(); local.decompose(lp, lq, ls)
      lq.toArray(footOut[i].q, f * 4); lp.toArray(footOut[i].p, f * 3)
    })
  }
  const tracks = [...out].map(([o, v]) => new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', motion.times, v))
  feet.forEach((ft, i) => {
    tracks.push(new THREE.QuaternionKeyframeTrack(ft.foot.name + '.quaternion', motion.times, footOut[i].q))
    tracks.push(new THREE.VectorKeyframeTrack(ft.foot.name + '.position', motion.times, footOut[i].p))
  })
  const clip = new THREE.AnimationClip(motion.name, motion.duration, tracks)
  const hipH = S.P(rig.hips).applyQuaternion(Fi).y
  clip.userData = { bob: motion.bob, times: motion.times, hipH }
  return clip
}

// how far (in the rig root's units) the hips sit below rest at time t of a retargeted clip
export function bobAt(clip, t) {
  const u = clip.userData; if (!u?.bob) return 0
  const n = u.times.length, d = clip.duration || 1, x = ((t % d) + d) % d / d * (n - 1), i = Math.floor(x), k = x - i
  return (u.bob[i] * (1 - k) + u.bob[Math.min(n - 1, i + 1)] * k) * u.hipH
}
