// Other visitors on the roof: a male or female figure in their own outfit colour, a name tag over the
// head, a speech bubble when they chat, and walking legs when they move.
import * as THREE from 'three'
import { makeAvatar, HEAD_TIME, blobShadow, animateAvatar } from './avatar.js'
import { dressVRM, disposeVRM } from './vrm.js'

const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

function label(text, opts = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d')
  const font = `${opts.weight || 700} 44px Syne, system-ui, sans-serif`
  x.font = font
  const lines = opts.wrap ? wrap(x, text, 520) : [text]
  const w = Math.min(600, Math.max(...lines.map(l => x.measureText(l).width)) + 56), lh = 54
  c.width = Math.ceil(w); c.height = lines.length * lh + 30
  x.font = font
  x.fillStyle = opts.bg || 'rgba(12,10,14,.72)'
  const r = Math.min(30, c.height / 2)
  x.beginPath(); x.roundRect(2, 2, c.width - 4, c.height - 4, r); x.fill()
  if (opts.stroke) { x.strokeStyle = opts.stroke; x.lineWidth = 3; x.stroke() }
  x.fillStyle = opts.color || '#e4ddd6'; x.textAlign = 'center'; x.textBaseline = 'middle'
  lines.forEach((l, i) => x.fillText(l, c.width / 2, 15 + lh * (i + .5)))
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }))
  const k = opts.scale || .0032
  sp.scale.set(c.width * k, c.height * k, 1)
  sp.renderOrder = 20
  return sp
}
function wrap(x, text, max) {
  const out = []; let line = ''
  for (const w of text.split(/\s+/)) {
    const t = line ? line + ' ' + w : w
    if (x.measureText(t).width > max && line) { out.push(line); line = w } else line = t
  }
  if (line) out.push(line)
  return out.slice(0, 4)
}

export function createPlayers(scene, Y) {
  const root = new THREE.Group(); root.position.y = Y; scene.add(root)
  const all = new Map()

  function upsert(id, p) {
    let e = all.get(id)
    if (e && e.g === p.g && e.n === p.n && e.v === (p.v || '') && e.a === (p.a || '')) return e
    const keep = e ? { x: e.x, z: e.z, yaw: e.yaw, tx: e.tx, tz: e.tz, tyaw: e.tyaw, seen: e.seen } : null
    if (e) remove(id)
    const seed = hash(id)
    const body = makeAvatar(p.g, seed, p.a)
    const tag = label(p.n, { stroke: 'rgba(255,59,31,.7)' }); tag.position.y = 2.0; body.add(tag)
    const shadow = blobShadow(.85); body.add(shadow)
    root.add(body)
    e = { id, n: p.n, g: p.g, v: p.v || '', a: p.a || '', body, tag, bubble: null, bubbleT: 0, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, tyaw: 0, m: false, ph: 0, seen: false, ...keep }
    body.visible = !!e.seen
    all.set(id, e)
    return e
  }
  function remove(id) {
    const e = all.get(id); if (!e) return
    root.remove(e.body); e.body.userData.removed = true
    e.body.userData.mixer?.stopAllAction()
    if (e.body.userData.vrm) disposeVRM(e.body.userData.vrm)
    e.body.traverse(o => { if (o.isSprite) { o.material.map?.dispose(); o.material.dispose() } })   // model geometry and materials are shared
    all.delete(id)
  }
  return {
    all,
    profile: upsert,
    pose(id, q) {
      const e = all.get(id); if (!e) return
      e.tx = q.x; e.tz = q.z; e.tyaw = q.yaw; e.m = q.m
      if ('d' in q) e.body.userData.dancing = !!q.d          // they pressed dance
      if (!e.seen) { e.seen = true; e.x = q.x; e.z = q.z; e.yaw = q.yaw; e.body.visible = true }
    },
    remove,
    // their own VRM arrived and parsed: swap it in if they still use that one (else throw it away)
    wear(id, v, vrm) {
      const e = all.get(id)
      if (!e || e.v !== v) { disposeVRM(vrm); return false }
      const dancing = e.body.userData.dancing
      dressVRM(e.body, vrm); e.body.userData.dancing = dancing
      return true
    },
    say(id, text) {
      const e = all.get(id); if (!e) return
      if (e.bubble) { e.body.remove(e.bubble); e.bubble.material.map.dispose(); e.bubble.material.dispose() }
      e.bubble = label(text, { wrap: true, weight: 600, bg: 'rgba(226,218,211,.9)', color: '#1a0c0a', scale: .0028 })
      e.bubble.position.y = 2.22 + e.bubble.scale.y / 2; e.body.add(e.bubble); e.bubbleT = 7
    },
    update(dt, t) {
      const k = 1 - Math.exp(-dt * 10)
      HEAD_TIME.value = t
      for (const e of all.values()) {
        if (!e.seen) continue
        const ox = e.x, oz = e.z
        e.x += (e.tx - e.x) * k; e.z += (e.tz - e.z) * k
        let dy = e.tyaw - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * k
        const sp = Math.hypot(e.x - ox, e.z - oz) / Math.max(dt, 1e-3)
                e.wk = (e.wk || 0) + (Math.min(1, sp / 1.2) - (e.wk || 0)) * (1 - Math.exp(-dt * 5))
        animateAvatar(e.body, dt, e.wk > .08 ? e.wk : 0)
        e.body.position.set(e.x, 0, e.z)
        e.body.rotation.y = e.yaw + Math.PI   // camera looks down -z; the figure faces +z
        if (e.bubble && (e.bubbleT -= dt) <= 0) { e.body.remove(e.bubble); e.bubble.material.map.dispose(); e.bubble.material.dispose(); e.bubble = null }
      }
    },
  }
}
