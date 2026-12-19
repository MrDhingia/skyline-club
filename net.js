// Live connection between everyone on the roof. Peer to peer over WebRTC (Trystero), found through
// public Nostr relays: no server of our own, no accounts, no keys. Each visitor publishes a small
// profile (name + chosen avatar), sends their position ~10 times a second, and chat messages go to everyone.
// A visitor's own VRM avatar file travels peer to peer too: the profile carries its fingerprint, anyone
// who hasn't got it asks the room, and only its owner answers, straight to the one who asked.
import { joinRoom } from 'trystero'

const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n)
export const cleanName = s => clean(s, 18)
export const cleanText = s => clean(s, 160)
const VID = /^[0-9a-f]{24}$/, AID = /^[a-z]{2,12}$/
const VRM_MAX = 25 * 1024 * 1024

export function createNet(h) {
  let room
  try { room = joinRoom({ appId: 'mrdhingia/afterglow-rooftop', identity: 'none' }, 'roof-1') }
  catch (e) { console.warn('[afterglow] could not join the room:', e); return null }

  const profile = room.makeUserState('profile', { n: '', g: 'm', a: '' }, { maxBytes: 200 })
  const pose = room.makeAction('pose')
  const chat = room.makeAction('chat')
  const names = new Map()
  const vreq = room.makeAction('vreq'), vfile = room.makeAction('vrm')
  let mine = null                       // { id, buf } of our own VRM, if we have one
  const wanted = new Set(), lastSent = new Map()

  profile.onChange((v, c) => {
    if (c.self) return
    if (c.removed || !v || !c.online) { if (names.has(c.userId)) { h.leave(c.userId, names.get(c.userId)); names.delete(c.userId) } return }
    const p = { n: cleanName(v.n) || 'Guest', g: v.g === 'f' ? 'f' : 'm', v: VID.test(v.v) ? v.v : '', a: AID.test(v.a) ? v.a : '' }
    const isNew = !names.has(c.userId)
    names.set(c.userId, p.n)
    h.profile(c.userId, p, isNew)
  }, { replay: true })

  pose.onMessage((d, { userId }) => {
    if (!d || typeof d !== 'object' || !names.has(userId)) return
    const x = +d.x, z = +d.z, y = +d.y
    if (![x, z, y].every(Number.isFinite)) return
    h.pose(userId, { x: Math.max(-22, Math.min(22, x)), z: Math.max(-22, Math.min(22, z)), yaw: y, m: !!d.m, d: !!d.d })
  })
  chat.onMessage((d, { userId }) => {
    const t = cleanText(d)
    if (t && names.has(userId)) h.chat(userId, names.get(userId), t)
  })
  // VRM files: answer requests for ours (at most once per peer every 20 s); take in only what we asked for
  vreq.onMessage((d, { peerId }) => {
    if (!mine || d?.v !== mine.id) return
    const now = performance.now(); if (now - (lastSent.get(peerId) || -1e9) < 20000) return; lastSent.set(peerId, now)
    vfile.send(mine.buf, { target: peerId, metadata: { v: mine.id } }).catch(() => {})
  })
  vfile.onReceive(({ byteLength, metadata }) => byteLength <= VRM_MAX && wanted.has(metadata?.v))
  vfile.onMessage((data, { metadata }) => {
    const v = metadata?.v; if (!wanted.has(v)) return
    const buf = data instanceof ArrayBuffer ? data : ArrayBuffer.isView(data) ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : null
    if (buf) { wanted.delete(v); h.vrm?.(v, buf) }
  })
  room.onPeerLeave?.(({ userId }) => {
    if (userId && names.has(userId)) { h.leave(userId, names.get(userId)); names.delete(userId) }
  })

  let lastPose = 0, lastChat = 0
  return {
    setProfile: (n, g, v, a) => profile.set({ n: cleanName(n), g, v: VID.test(v) ? v : '', a: AID.test(a) ? a : '' }),
    shareVRM(id, buf) { mine = id && buf ? { id, buf } : null },
    requestVRM(v) { if (!VID.test(v)) return; wanted.add(v); vreq.send({ v }).catch(() => {}) },
    sendPose(x, z, yaw, moving, dancing) {
      const now = performance.now(); if (now - lastPose < 100) return; lastPose = now
      pose.send({ x: +x.toFixed(2), z: +z.toFixed(2), y: +yaw.toFixed(3), m: moving ? 1 : 0, d: dancing ? 1 : 0 }).catch(() => {})
    },
    sendChat(t) {
      const now = performance.now(); if (now - lastChat < 700) return false; lastChat = now
      t = cleanText(t); if (!t) return false
      chat.send(t).catch(() => {}); return t
    },
    count: () => names.size + 1,
    leave: () => room.leave(),
  }
}
