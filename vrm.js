// Visitors' own VRM avatars. A VRM is a glTF character with a standard humanoid bone map, so the same
// CC0 idle, walk and dance can be carried onto any of them (retarget.js) through its normalized bones.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { motions } from './avatar.js'
import { bindVRM, applyMotion } from './retarget.js'

export const VRM_MAX = 25 * 1024 * 1024
let lib = null
const getLib = () => lib ??= import('@pixiv/three-vrm')

// parse a .vrm file (ArrayBuffer) into a VRM ready to animate; throws if it isn't one
export async function parseVRM(buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 20 || buf.byteLength > VRM_MAX) throw new Error('not a VRM file')
  if (new TextDecoder().decode(new Uint8Array(buf, 0, 4)) !== 'glTF') throw new Error('not a VRM file')
  const { VRMLoaderPlugin, VRMUtils } = await getLib()
  const loader = new GLTFLoader()
  loader.register(p => new VRMLoaderPlugin(p))
  const gltf = await loader.parseAsync(buf, '')
  const vrm = gltf.userData.vrm
  if (!vrm?.humanoid?.getNormalizedBoneNode('hips')) throw new Error('not a VRM avatar')
  VRMUtils.removeUnnecessaryVertices(gltf.scene)
  VRMUtils.combineSkeletons?.(gltf.scene)
  VRMUtils.rotateVRM0(vrm)                                 // old VRM 0.x files face the other way
  vrm.scene.traverse(o => { if (o.isMesh) o.frustumCulled = false })
  return vrm
}

// put a parsed VRM into a visitor's body group (optionally scaled to a height); animateAvatar drives it
export function dressVRM(body, vrm, height = 0) {
  const u = body.userData
  if (u.model) { u.mixer?.stopAllAction(); body.remove(u.model) }
  if (u.vrm) disposeVRM(u.vrm)
  // VRM faces +Z like the CC0 files, so it gets the same half turn and the dance code applies as is
  const model = new THREE.Group(); model.rotation.y = Math.PI; model.add(vrm.scene)
  let baseY = 0
  if (height) {                                            // scale to a set height, feet on the floor
    vrm.scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(vrm.scene, true), sc = height / (box.max.y - box.min.y)
    model.scale.setScalar(sc); baseY = -box.min.y * sc
  }
  model.position.y = baseY
  body.add(model)
  const rig = bindVRM(vrm), M = motions(), mixer = new THREE.AnimationMixer(vrm.scene), A = {}
  for (const k of ['idle', 'walk', 'dance']) { A[k] = mixer.clipAction(applyMotion(rig, M[k])); A[k].play(); A[k].setEffectiveWeight(0) }
  A.idle.time = Math.random() * A.idle.getClip().duration; A.dance.time = Math.random() * A.dance.getClip().duration
  Object.assign(u, { mixer, A, model, baseY, vrm, w: { idle: 1, walk: 0, dance: 0 } })
  u.dancing ??= Math.random() < .6
}

export function disposeVRM(vrm) {
  getLib().then(({ VRMUtils }) => VRMUtils.deepDispose(vrm.scene)).catch(() => {})
}
