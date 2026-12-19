// The party terrace on the roof: red neon slat wall, long bar with red under-glow, gravel floor,
// butterfly chairs, glass balustrade and the lift you arrive in.
// Local coordinates: x east, z south, y up from the roof deck. The sunset glow is in the west (-x).
import * as THREE from 'three'
import { buildRig } from './lightrig.js'
import { buildAtmos } from './atmos.js'

const RED = 0xff2a12
export const EDGE = 21.2   // how far from the centre you can walk (the glass rail is just beyond)

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat) }
  return t
}

function gravelTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f8780'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 26000; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = .8 + Math.random() * 2.4, v = 120 + Math.random() * 120
      g.fillStyle = `rgb(${v},${v * .96 | 0},${v * .92 | 0})`
      g.beginPath(); g.ellipse(x, y, r, r * (.6 + Math.random() * .5), Math.random() * 3, 0, 7); g.fill()
      if (Math.random() < .3) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + r * .5, y + r * .5, r * .7, 0, 7); g.fill() }
    }
  }, 9)
}

function makeChair(mats) {
  const g = new THREE.Group()
  const rod = new THREE.CylinderGeometry(.015, .015, 1.15, 6)
  for (const [x, z, rx, rz] of [[-.32, .2, .45, .3], [.32, .2, .45, -.3], [-.32, -.25, -.45, .3], [.32, -.25, -.45, -.3]]) {
    const m = new THREE.Mesh(rod, mats.metal); m.position.set(x * .8, .45, z); m.rotation.set(rx, 0, rz); g.add(m)
  }
  const sg = new THREE.PlaneGeometry(.78, 1.05, 6, 10)
  const p = sg.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    p.setXYZ(i, x, .55 + y * .62 - x * x * .25, -y * .48 + (y * y) * .5 - .05)
  }
  sg.computeVertexNormals()
  g.add(new THREE.Mesh(sg, mats.sling))
  return g
}

export function buildRooftop(scene, Y) {
  const root = new THREE.Group(); root.position.y = Y; scene.add(root)
  const colliders = []   // [x0, z0, x1, z1]
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); root.add(m); return m }

  const mats = {
    gravel: (() => { const t = gravelTex(); return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 1, color: 0xd9d2cc }) })(),
    coping: new THREE.MeshStandardMaterial({ color: 0x3b3a3a, roughness: .8 }),
    slat: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: .55, metalness: .3 }),
    neon: new THREE.MeshStandardMaterial({ color: 0x220000, emissive: RED, emissiveIntensity: 7 }),
    barBody: new THREE.MeshStandardMaterial({ color: 0x9a7a62, roughness: .55 }),
    barTop: new THREE.MeshStandardMaterial({ color: 0xc9a283, roughness: .35 }),
    glow: new THREE.MeshStandardMaterial({ color: 0x220000, emissive: RED, emissiveIntensity: 5 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x141212, roughness: .7 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x9a9ca0, metalness: .9, roughness: .25 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x88aabb, metalness: .2, roughness: .05, transparent: true, opacity: .13, depthWrite: false }),
    rail: new THREE.MeshStandardMaterial({ color: 0x1c1c1e, metalness: .7, roughness: .35 }),
    sling: new THREE.MeshStandardMaterial({ color: 0x4a2c1e, roughness: .8, side: THREE.DoubleSide }),
    concrete: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: .9 }),
    door: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb27a, emissiveIntensity: 1.6 }),
    lantern: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffa060, emissiveIntensity: 3 }),
  }

  // deck
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(43, 43).rotateX(-Math.PI / 2), mats.gravel)
  deck.position.y = .02; root.add(deck)
  for (const [w, d, x, z] of [[44, .6, 0, -21.7], [44, .6, 0, 21.7], [.6, 44, -21.7, 0], [.6, 44, 21.7, 0]]) box(w, .12, d, mats.coping, x, .06, z)

  // glass balustrade + rail
  for (const [w, d, x, z] of [[43.4, .04, 0, -21.75], [43.4, .04, 0, 21.75], [.04, 43.4, -21.75, 0], [.04, 43.4, 21.75, 0]]) {
    box(w, 1.1, d, mats.glass, x, .67, z)
    box(w + (d > 1 ? .08 : 0), .07, d + (w > 1 ? .08 : 0), mats.rail, x, 1.24, z)
  }

  // red neon slat wall along the east side
  const WX = 16
  const slatGeo = new THREE.BoxGeometry(.38, 6.6, .14)
  const nSlats = 36
  const slats = new THREE.InstancedMesh(slatGeo, mats.slat, nSlats)
  const m4 = new THREE.Matrix4()
  for (let i = 0; i < nSlats; i++) { const z = -14 + i * .8; slats.setMatrixAt(i, m4.makeTranslation(WX, 3.3, z)) }
  root.add(slats)
  const tubes = []
  for (let i = 0; i < nSlats - 1; i += 2) {
    const z = -14 + i * .8 + .4
    const t = box(.06, 2.9, .06, mats.neon, WX - .12, 3.7, z); tubes.push(t)
  }
  colliders.push([WX - .3, -14.3, WX + .3, 14.3])

  // glowing amber tile, like the reference counter (used on the DJ booth front)
  const tileTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')
    x.fillStyle = '#1a0800'; x.fillRect(0, 0, 512, 256)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) {
      const v = .7 + Math.random() * .3, l = 40 + Math.random() * 14
      const g = x.createLinearGradient(0, j * 64, 0, j * 64 + 64)
      g.addColorStop(0, `hsl(${22 + Math.random() * 8},100%,${l * .8 * v}%)`); g.addColorStop(1, `hsl(${30 + Math.random() * 6},100%,${l * v}%)`)
      x.fillStyle = g; x.fillRect(i * 32 + 2, j * 64 + 2, 28, 60)
      x.globalAlpha = .18; x.fillStyle = '#000'                       // a little texture in each tile
      for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(i * 32 + 2 + Math.random() * 28, j * 64 + 2 + Math.random() * 60, 2 + Math.random() * 6, 1 + Math.random() * 4, Math.random() * 3, 0, 7); x.fill() }
      x.globalAlpha = 1
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t
  })()
  mats.tile = new THREE.MeshStandardMaterial({ color: 0x1a0a04, roughness: .35, emissive: 0xffffff, emissiveMap: tileTex, emissiveIntensity: 1.6 })

  /* ---------- DJ booth on the east side, in front of the neon wall ---------- */
  const DX = 11.6
  {
    const front = tileTex.clone(); front.needsUpdate = true; front.repeat.set(1.6, 1)
    const tm = mats.tile.clone(); tm.emissiveMap = front; mats.tileBooth = tm
    // booth body: the glowing tile face looks west at the dance floor
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.12, 5.2), [mats.dark, tm, mats.dark, mats.dark, mats.dark, mats.dark])
    body.position.set(DX, .56, 0); root.add(body)
    box(1.5, .06, 5.4, mats.slat, DX, 1.15, 0)                                     // black top
    box(.04, .04, 5.2, mats.glow, DX - .7, .05, 0)                                 // glow at its foot
    colliders.push([DX - .8, -2.8, DX + .8, 2.8])
    // two turntables and a mixer
    const platter = new THREE.CylinderGeometry(.17, .17, .025, 32)
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x1c1c20, metalness: .6, roughness: .3 })
    const vinyl = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .25 })
    var platters = []
    for (const z of [-.75, .75]) {
      box(.5, .06, .56, deckMat, DX + .05, 1.21, z)
      const p = new THREE.Mesh(platter, vinyl); p.position.set(DX + .05, 1.255, z); root.add(p); platters.push(p)
      const lbl = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .028, 16), mats.glow); lbl.position.set(DX + .05, 1.258, z); root.add(lbl)
      const arm = box(.015, .015, .22, mats.metal, DX + .2, 1.29, z + .1); arm.rotation.y = .4
    }
    box(.42, .08, .34, deckMat, DX + .05, 1.22, 0)                                // mixer
    const ledMat = new THREE.MeshStandardMaterial({ color: 0, emissive: 0xff7a2a, emissiveIntensity: 3 })
    var leds = []
    for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) { const l = box(.02, .015, .02, ledMat.clone(), DX - .08 + k * .028, 1.27, -.06 + i * .12); leds.push([l, k]) }
    // laptop
    const lap = box(.02, .22, .32, new THREE.MeshStandardMaterial({ color: 0x0a0a0a, emissive: 0x2a3550, emissiveIntensity: .8 }), DX + .4, 1.33, -1.6); lap.rotation.z = -.25
    box(.24, .015, .32, mats.metal, DX + .3, 1.19, -1.6)
  }

  /* ---------- speaker towers with glowing rings ---------- */
  const spkMat = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, metalness: .85, roughness: .22 })
  mats.ring = new THREE.MeshStandardMaterial({ color: 0x220800, emissive: 0xff5a14, emissiveIntensity: 1.2 })
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x120604, roughness: .5, emissive: 0x3a0c02, emissiveIntensity: 1 })
  const cones = [], spkLights = []
  for (const [z, h, k] of [[-4.1, 3.6, 3], [4.1, 3.6, 3], [-8.4, 2.5, 2], [8.4, 2.5, 2]]) {
    const sx = DX + .6
    box(.95, h, 1.25, spkMat, sx, h / 2, z)
    colliders.push([sx - .55, z - .7, sx + .55, z + .7])
    for (let i = 0; i < k; i++) {
      const y = h - .62 - i * 1.0
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.4, .022, 10, 48), mats.ring); ring.position.set(sx - .49, y, z); ring.rotation.y = Math.PI / 2; root.add(ring)
      const inner = new THREE.Mesh(new THREE.TorusGeometry(.33, .012, 8, 40), mats.ring); inner.position.set(sx - .49, y, z); inner.rotation.y = Math.PI / 2; root.add(inner)
      const cone = new THREE.Mesh(new THREE.ConeGeometry(.36, .16, 32, 1, true), coneMat); cone.rotation.z = Math.PI / 2; cone.position.set(sx - .44, y, z); root.add(cone); cones.push(cone)
      const cap = new THREE.Mesh(new THREE.SphereGeometry(.08, 16, 10), spkMat); cap.position.set(sx - .48, y, z); root.add(cap); cones.push(cap)
    }
    const l = new THREE.PointLight(0xff5a14, 6, 5, 2); l.position.set(sx - 2.2, h - 1.2, z); root.add(l); spkLights.push(l)
  }

  // light from the neon wall and the booth
  const lights = []
  for (const z of [-10, -3.5, 3.5, 10]) { const l = new THREE.PointLight(RED, 45, 15, 2); l.position.set(WX - 1.2, 3.6, z); root.add(l); lights.push(l) }
  const boothLight = new THREE.PointLight(0xff7a2a, 10, 6, 2); boothLight.position.set(DX - 1.3, .5, 0); root.add(boothLight)

  /* ---------- the bar, moved to the west side: counter faces east at the dance floor ---------- */
  const BX = -10.6
  box(1.0, .95, 14.4, mats.barBody, BX, .62, 0)
  box(1.25, .07, 14.8, mats.barTop, BX + .05, 1.13, 0)
  box(.04, .05, 14.2, mats.glow, BX + .53, .14, 0)          // under-glow strip in the toe recess
  box(.9, .12, 14.2, mats.dark, BX - .05, .08, 0)
  colliders.push([BX - .6, -7.5, BX + .7, 7.5])
  box(.7, .95, 13.6, mats.dark, BX - 3, .48, 0)            // back bar (low, so the sunset stays in view)
  colliders.push([BX - 3.4, -6.9, BX - 2.6, 6.9])
  const bottleGeo = new THREE.CylinderGeometry(.05, .055, .32, 10); bottleGeo.translate(0, .16, 0)
  const bottleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .15, metalness: .1, transparent: true, opacity: .85 })
  const bottles = new THREE.InstancedMesh(bottleGeo, bottleMat, 60)
  const col = new THREE.Color()
  for (let i = 0; i < 60; i++) {
    const z = -6.4 + (i % 30) * .44 + (Math.random() - .5) * .08, x = BX - 2.85 + (i < 30 ? -.15 : .15)
    bottles.setMatrixAt(i, m4.compose(new THREE.Vector3(x, .96, z), new THREE.Quaternion(), new THREE.Vector3(1, .8 + Math.random() * .5, 1)))
    bottles.setColorAt(i, col.setHSL([.08, .1, .3, .55, 0][i % 5], .6, .35 + Math.random() * .25))
  }
  root.add(bottles)
  const shakerGeo = new THREE.CylinderGeometry(.045, .04, .2, 10)
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(shakerGeo, mats.metal); m.position.set(BX - .1 + (Math.random() - .5) * .3, 1.27, -6.5 + i * 1 + Math.random() * .4); root.add(m) }
  // glowing ice bucket on the counter, like the reference
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.26, .2, .3, 24), new THREE.MeshStandardMaterial({ color: 0x220a02, emissive: 0xff7a2a, emissiveIntensity: 2 }))
  bucket.position.set(BX, 1.32, -3); root.add(bucket)
  for (const z of [-5, 0, 5]) { const l = new THREE.PointLight(RED, 9, 6, 2); l.position.set(BX + 1.1, .06, z); root.add(l); lights.push(l) }
  const barTopLight = new THREE.PointLight(0xff6a40, 8, 6, 2); barTopLight.position.set(BX - 1.2, 2.4, 0); root.add(barTopLight)

  // lift core (where you arrive)
  box(6.2, 3.5, 7, mats.concrete, 18.6, 1.75, 18)
  const door = box(.05, 2.3, 1.6, mats.door, 15.47, 1.15, 18)
  const doorLight = new THREE.PointLight(0xffb27a, 6, 7, 2); doorLight.position.set(14.6, 1.8, 18); root.add(doorLight)
  colliders.push([15.4, 14.4, 21.8, 21.8])

  // lounge on the west side: butterfly chairs facing the sunset glow, low tables with lanterns
  const lounge = [[-18.6, -10.5], [-19, -8], [-18.6, 9], [-19, 11.5], [-17.6, 15.5]]
  lounge.forEach(([x, z], i) => {
    const c = makeChair(mats); c.position.set(x, 0, z); c.rotation.y = -Math.PI / 2 + (Math.random() - .5) * .5; root.add(c)
    colliders.push([x - .4, z - .4, x + .4, z + .4])
  })
  for (const [x, z] of [[-17.3, -9.2], [-17.3, 10.2]]) {
    box(.7, .38, .7, mats.dark, x, .19, z)
    const lan = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .18, 12), mats.lantern); lan.position.set(x, .47, z); root.add(lan)
    const l = new THREE.PointLight(0xffa060, 4, 6, 2); l.position.set(x, .7, z); root.add(l)
    colliders.push([x - .45, z - .45, x + .45, z + .45])
  }

  // soft warm light strip at the foot of the rail
  for (const [w, d, x, z] of [[43, .05, 0, -21.3], [43, .05, 0, 21.3], [.05, 43, -21.3, 0], [.05, 43, 21.3, 0]]) {
    const s = box(w, .04, d, new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffa36b, emissiveIntensity: .35 }), x, .14, z)
  }

  const rig = buildRig(root, { floorMaterial: mats.gravel })
  const atmos = buildAtmos(root)

  const hemi = new THREE.HemisphereLight(0x4a6874, 0x2a1410, 1.1); root.add(hemi)

  return {
    root, colliders,
    spawn: { x: 13.2, z: 18.2, yaw: Math.PI * .38 },
    musicPos: new THREE.Vector3(DX, Y + 2.5, 0),
    update(t, beat, camera) {
      rig.update(t, beat, camera)
      atmos.update(t, beat)
      const pulse = 1 + beat * .35
      mats.neon.emissiveIntensity = 7 * pulse
      mats.glow.emissiveIntensity = 5 * (1 + beat * .2)
      lights.forEach((l, i) => l.intensity = (i < 4 ? 45 : 9) * (1 + beat * .25))
      mats.ring.emissiveIntensity = 1.1 + beat * 1.6
      mats.tile.emissiveIntensity = mats.tileBooth.emissiveIntensity = .9 + beat * .25
      spkLights.forEach(l => l.intensity = 1.5 + beat * 3)
      cones.forEach((c, i) => { c.position.x = DX + .6 - (i % 2 ? .48 : .44) - beat * .035 })   // cones pump on the kick
      platters.forEach(p => p.rotation.y = -t * 3.5)
      leds.forEach(([l, k]) => l.material.emissiveIntensity = (k / 6 < beat * 1.1 + .15) ? 4 : .2)
    },
  }
}
