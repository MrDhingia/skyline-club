import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { buildCity, ATM, TOWER } from './city.js'
import { buildRooftop, EDGE } from './rooftop.js'
import { createAudio, TRACKS } from './audio.js'
import { createNet, cleanName } from './net.js'
import { createPlayers } from './players.js'
import { loadAvatars, CAST, genderOf, drawPortraits } from './avatar.js'
import { parseVRM, disposeVRM, VRM_MAX } from './vrm.js'

const $ = id => document.getElementById(id)
const isTouch = matchMedia('(pointer: coarse)').matches
if (isTouch) { document.documentElement.classList.add('touch'); $('keys').textContent = 'Left thumb to walk · right thumb to look around' }
const Y = TOWER.height, EYE = 1.65

/* ---------------- renderer ---------------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75))
renderer.setSize(innerWidth, innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.1
$('app').appendChild(renderer.domElement)

const scene = new THREE.Scene()
scene.fog = new THREE.FogExp2(ATM.uFogCol.value.getHex(), ATM.uFogDen.value)
const camera = new THREE.PerspectiveCamera(isTouch ? 72 : 66, innerWidth / innerHeight, .05, 20000)

// soft reflections everywhere: a small dusk environment (teal sky, warm sunset glow in the west, red neon glow)
{
  const env = new THREE.Scene()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader:
    'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `
varying vec3 vD; void main(){ vec3 d = normalize(vD);
  vec3 c = mix(vec3(.05, .12, .15), vec3(.01, .02, .04), max(d.y, 0.0));
  c += vec3(1.0, .4, .18) * pow(max(dot(normalize(d.xz + 1e-5), vec2(-1.0, .25)), 0.0), 3.0) * exp(-max(d.y, 0.0) * 5.0) * 1.4;
  c = mix(c, vec3(.06, .02, .02), smoothstep(0.0, -.3, d.y));
  gl_FragColor = vec4(c, 1.0); }` }))
  env.add(dome)
  for (const z of [-3, 0, 3]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, .3, .12) })); p.position.set(6, 1, z); p.lookAt(0, 1, 0); env.add(p) }
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(env, .02).texture
  scene.environmentIntensity = .55
  pm.dispose()
}

// post: multisampled HDR target (smooth edges), bloom, tone map, then a cinematic grade
const rt = new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), { type: THREE.HalfFloatType, samples: isTouch ? 2 : 4 })
const composer = new EffectComposer(renderer, rt)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), .85, .55, .88)
composer.addPass(bloom)
composer.addPass(new OutputPass())
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(innerWidth, innerHeight) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 c = vUv - .5; float r2 = dot(c, c);
  // a touch of lens fringing toward the edges
  vec2 off = c * r2 * .012;
  vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
  // split tone: teal in the shadows, warm in the highlights, a little more contrast
  float l = dot(col, vec3(.2126, .7152, .0722));
  col += vec3(-.012, .006, .018) * (1.0 - smoothstep(0.0, .35, l)) + vec3(.025, .008, -.02) * smoothstep(.45, 1.0, l);
  col = mix(vec3(l), col, 1.08);
  col = (col - .5) * 1.05 + .5;
  // vignette
  col *= 1.0 - smoothstep(.18, .75, r2 * 1.6) * .38;
  // fine film grain
  col += (h(vUv * uRes + fract(uTime) * 91.0) - .5) * .028;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}` })
composer.addPass(grade)

const city = buildCity(scene)
const roof = buildRooftop(scene, Y)

/* ---------------- player ---------------- */
const player = { x: roof.spawn.x, z: roof.spawn.z, yaw: roof.spawn.yaw, body: roof.spawn.yaw, pitch: -.1, bob: 0 }
const keys = new Set()
let walking = false
const typing = () => document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
addEventListener('keydown', e => { if (typing()) return; keys.add(e.code); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault() })
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', () => keys.clear())

const canvas = renderer.domElement
let dragging = null
canvas.addEventListener('click', () => { if (walking && !isTouch && document.pointerLockElement !== canvas) { try { canvas.requestPointerLock?.()?.catch?.(() => {}) } catch {} } })
// right-click lets the mouse go, like Esc (and never opens the browser menu over the scene)
canvas.addEventListener('contextmenu', e => e.preventDefault())
canvas.addEventListener('mousedown', e => { if (e.button === 2 && document.pointerLockElement === canvas) document.exitPointerLock() })
document.addEventListener('pointerlockchange', () => { $('cross').style.opacity = document.pointerLockElement === canvas ? 1 : .35 })
addEventListener('mousemove', e => {
  if (!walking || document.pointerLockElement !== canvas) return
  look(e.movementX, e.movementY, .0022)
})
function look(dx, dy, k) {
  player.yaw -= dx * k
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * k, -1.35, 1.3)
}
// drag to look (touch, or mouse before pointer lock), left thumb joystick on touch
const joy = $('joy'), move = { x: 0, y: 0 }
let joyId = null, joyO = null
canvas.addEventListener('pointerdown', e => {
  if (!walking) return
  if (e.pointerType === 'touch' && e.clientX < innerWidth * .45 && joyId === null) {
    joyId = e.pointerId; joyO = { x: e.clientX, y: e.clientY }
    joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.classList.remove('hide')
  } else if (document.pointerLockElement !== canvas) dragging = { id: e.pointerId, x: e.clientX, y: e.clientY }
})
addEventListener('pointermove', e => {
  if (e.pointerId === joyId) {
    let dx = (e.clientX - joyO.x) / 48, dy = (e.clientY - joyO.y) / 48; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l }
    move.x = dx; move.y = dy; joy.firstElementChild.style.transform = `translate(${dx * 34}px,${dy * 34}px)`
  } else if (dragging && e.pointerId === dragging.id) {
    look(e.clientX - dragging.x, e.clientY - dragging.y, e.pointerType === 'touch' ? .005 : .004)
    dragging.x = e.clientX; dragging.y = e.clientY
  }
})
const endPtr = e => {
  if (e.pointerId === joyId) { joyId = null; move.x = move.y = 0; joy.classList.add('hide'); joy.firstElementChild.style.transform = '' }
  if (dragging && e.pointerId === dragging.id) dragging = null
}
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr)

const R = .32
function collide() {
  player.x = THREE.MathUtils.clamp(player.x, -EDGE, EDGE)
  player.z = THREE.MathUtils.clamp(player.z, -EDGE, EDGE)
  for (const [x0, z0, x1, z1] of roof.colliders) {
    const cx = THREE.MathUtils.clamp(player.x, x0, x1), cz = THREE.MathUtils.clamp(player.z, z0, z1)
    const dx = player.x - cx, dz = player.z - cz, d = Math.hypot(dx, dz)
    if (d < R) {
      if (d > 1e-4) { player.x = cx + dx / d * R; player.z = cz + dz / d * R }
      else {  // inside the box: push out the shortest way
        const opts = [[x0 - R - player.x, 0], [x1 + R - player.x, 0], [0, z0 - R - player.z], [0, z1 + R - player.z]]
        opts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); player.x += opts[0][0]; player.z += opts[0][1]
      }
    }
  }
}
function stepPlayer(dt) {
  let f = 0, s = 0
  if (keys.has('KeyW') || keys.has('ArrowUp')) f++
  if (keys.has('KeyS') || keys.has('ArrowDown')) f--
  if (keys.has('KeyD') || keys.has('ArrowRight')) s++
  if (keys.has('KeyA') || keys.has('ArrowLeft')) s--
  f -= move.y; s += move.x
  const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l }
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4.6 : 2.4
  const sy = Math.sin(player.yaw), cy = Math.cos(player.yaw)
  player.x += (-sy * f + cy * s) * speed * dt
  player.z += (-cy * f - sy * s) * speed * dt
  collide()
  const moving = Math.hypot(f, s) > .1
  player.bob += dt * (moving ? speed * 2.4 : 0)
  player.moving = moving
  if (moving && dancing) setDance(false)
  // your body: in first person, or while walking, it turns to where you look; standing still in the
  // step-back view the mouse swings the camera around you, so you can see your front
  if (view.d < .5 || moving) { let d = player.yaw - player.body; d = Math.atan2(Math.sin(d), Math.cos(d)); player.body += d * (view.d < .5 ? 1 : 1 - Math.exp(-dt * 10)) }
  camera.quaternion.setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'))
  // scroll (or V) to step back and see yourself; all the way in is first person
  view.d += (view.want - view.d) * (1 - Math.exp(-dt * 8))
  if (view.d < .15) camera.position.set(player.x, Y + EYE + (moving ? Math.sin(player.bob) * .025 : 0), player.z)
  else {
    camera.position.set(0, 0, view.d).applyQuaternion(camera.quaternion).add(new THREE.Vector3(player.x, Y + EYE - .05 + view.d * .08, player.z))
    camera.position.y = Math.max(camera.position.y, Y + .35)
  }
}
const view = { d: 0, want: 0 }
const VIEW_MAX = 7
addEventListener('wheel', e => {
  if (!walking || e.target.closest?.('#chat')) return
  view.want = THREE.MathUtils.clamp(view.want + e.deltaY * .004, 0, VIEW_MAX)
  if (view.want < .4 && e.deltaY < 0) view.want = 0
  else if (view.want > 0 && view.want < 1.6 && e.deltaY > 0) view.want = 1.6     // jump straight out past your own head
}, { passive: true })
addEventListener('keydown', e => { if (walking && !typing() && e.code === 'KeyV') view.want = view.want > 0 ? 0 : 3.2 })
$('bview').onclick = e => { e.currentTarget.blur(); if (walking) view.want = view.want > 0 ? 0 : 3.2 }    // phones: no scroll wheel

/* ---------------- intro shot + arrival glide ---------------- */
let introT = 0, glide = null
function introCamera(dt) {
  introT += dt * .045
  const r = 150, a = introT + 2.2
  camera.position.set(Math.cos(a) * r, Y + 46 + Math.sin(introT * .7) * 8, Math.sin(a) * r)
  camera.lookAt(0, Y + 4, 0)
}
function stepGlide(dt) {
  glide.k = Math.min(1, glide.k + dt / glide.dur)
  const s = glide.k * glide.k * (3 - 2 * glide.k)
  const end = new THREE.Vector3(player.x, Y + EYE, player.z)
  camera.position.lerpVectors(glide.p0, end, s)
  camera.position.y += Math.sin(Math.PI * s) * 14
  camera.quaternion.slerpQuaternions(glide.q0, new THREE.Quaternion().setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ')), s)
  if (glide.k >= 1) { glide = null; walking = true; toast(`Welcome up, ${myName}`) }
}

/* ---------------- audio + UI ---------------- */
let audio = null, muted = false
$('bsound').onclick = () => {
  muted = !muted; audio?.setMuted(muted)
  $('bsound').classList.toggle('on', !muted); $('bsound').textContent = muted ? 'Sound off' : 'Sound on'
}
addEventListener('keydown', e => { if (!typing() && e.code === 'KeyM') $('bsound').click() })
const toastEl = $('toast'); let toastT
function toast(m) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2600) }
// your own music: Next track (or N) changes only what you hear, and is remembered on this device
let track = Math.min(TRACKS.length - 1, Math.max(0, +localStorage.getItem('ag-t') || 0))
const showTrack = () => { $('nowp').textContent = `♪ ${TRACKS[track].name} · ${TRACKS[track].genre}` }
showTrack()
$('bnext').onclick = e => {
  e.currentTarget.blur()
  track = (track + 1) % TRACKS.length; localStorage.setItem('ag-t', track)
  audio?.setTrack(track); showTrack(); toast(`${TRACKS[track].name} · ${TRACKS[track].genre}`)
}
addEventListener('keydown', e => { if (walking && !typing() && e.code === 'KeyN') $('bnext').click() })

/* ---------------- who you are ---------------- */
// pick one of the six avatars, or your own VRM; others are told which, so they see the same one
const PRESETS = [...CAST.f, ...CAST.m]
let choice = localStorage.getItem('ag-a') || ''
if (!PRESETS.includes(choice) && choice !== 'vrm') choice = localStorage.getItem('ag-g') === 'f' ? 'female' : 'male'
let lastPreset = PRESETS.includes(choice) ? choice : PRESETS.includes(localStorage.getItem('ag-p')) ? localStorage.getItem('ag-p') : 'male'
let gender = genderOf(lastPreset)
const pname = $('pname'); pname.value = localStorage.getItem('ag-n') || ''
const atiles = [...document.querySelectorAll('#apick button')]
function markPick() {
  if (choice === 'vrm' && !myVRM) choice = lastPreset
  atiles.forEach(b => { const on = b.dataset.a === choice; b.classList.toggle('on', on); b.setAttribute('aria-checked', on) })
}
const sendProfile = () => { net?.setProfile(myName, gender, choice === 'vrm' ? myVRM?.id : '', choice === 'vrm' ? '' : choice); updateSelf() }
function pick(a) {
  if (a === 'vrm' && (!myVRM || choice === 'vrm')) { $('vfile').click(); return }   // no file yet, or pick another
  choice = a; if (a !== 'vrm') { lastPreset = a; gender = genderOf(a) }
  markPick(); sendProfile()
}
atiles.forEach(b => b.onclick = () => pick(b.dataset.a))
pname.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('enter').disabled) $('enter').click() })

/* ---------------- your own VRM avatar (kept in this browser, sent to others peer to peer) ---------------- */
const idb = (mode, fn) => new Promise((res, rej) => {
  const r = indexedDB.open('afterglow', 1)       // storage name kept so visitors keep the VRM they saved
  r.onupgradeneeded = () => r.result.createObjectStore('kv')
  r.onerror = () => rej(r.error)
  r.onsuccess = () => { const tx = r.result.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = () => res(q?.result); tx.onerror = () => rej(tx.error) }
})
const fingerprint = async buf => [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('')
const MB = n => (n / 1048576).toFixed(1) + ' MB'
let myVRM = null                                       // { id, buf, name }
const vinfo = $('vinfo'), vlabel = $('vlabel'), vclear = $('vclear')
function showVRM(msg, err) {
  vinfo.textContent = msg; vinfo.classList.toggle('err', !!err)
  $('vtile').classList.toggle('has', !!myVRM); vclear.hidden = !myVRM
  vlabel.textContent = myVRM ? myVRM.name.slice(0, 10) : 'Your VRM'
  markPick()
}
const vrmReady = v => showVRM(`${v.name} · ${MB(v.buf.byteLength)} · others will see this avatar`)
markPick()
idb('readonly', st => st.get('vrm')).then(v => { if (v?.id && v.buf instanceof ArrayBuffer) { myVRM = v; if (localStorage.getItem('ag-a') === 'vrm') choice = 'vrm'; vrmReady(v) } }).catch(() => {})
$('vfile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return
  if (f.size > VRM_MAX) return showVRM(`That file is ${MB(f.size)}: the limit is 25 MB`, true)
  showVRM('Checking your avatar…')
  try {
    const buf = await f.arrayBuffer()
    disposeVRM(await parseVRM(buf.slice(0)))           // make sure it really is a VRM before keeping it
    myVRM = { id: await fingerprint(buf), buf, name: cleanName(f.name.replace(/\.vrm$/i, '')) || 'avatar' }
    idb('readwrite', st => st.put(myVRM, 'vrm')).catch(() => {})
    choice = 'vrm'; vrmReady(myVRM)
    if (net) { net.shareVRM(myVRM.id, myVRM.buf); sendProfile() }
  } catch (err) { myVRM = null; showVRM('That file is not a VRM avatar', true) }
}
vclear.onclick = () => {
  myVRM = null; choice = lastPreset; idb('readwrite', st => st.delete('vrm')).catch(() => {}); showVRM('')
  if (net) { net.shareVRM(null); sendProfile() }
}

// other visitors' VRMs: fetched once per file, checked against the fingerprint they announced
const vrmFiles = new Map(), vrmWait = new Map()
function fetchVRM(v) {
  if (!vrmFiles.has(v)) vrmFiles.set(v, new Promise((res, rej) => {
    vrmWait.set(v, res); let tries = 0
    const ask = () => {
      if (!vrmWait.has(v)) return
      if (++tries > 4) { vrmWait.delete(v); vrmFiles.delete(v); return rej(new Error('no reply')) }
      net?.requestVRM(v); setTimeout(ask, 40000)
    }
    ask()
  }))
  return vrmFiles.get(v)
}
async function gotVRM(v, buf) {
  if (vrmWait.has(v) && await fingerprint(buf) === v) { vrmWait.get(v)(buf); vrmWait.delete(v) }
}
async function wearVRM(id, v) {
  try {
    await avatarsReady
    const buf = await fetchVRM(v)
    if (others.all.get(id)?.v !== v) return
    others.wear(id, v, await parseVRM(buf.slice(0)))
  } catch (e) { console.warn('[skyline] VRM avatar', e) }
}

/* ---------------- other people + chat ---------------- */
const others = createPlayers(scene, Y)
// you, as others see you: shown when you step back from first person
const SELF = '__me'
// dance: B or the Dance button; walking stops it. Stepping back shows you dancing
let dancing = false
function setDance(on) {
  dancing = on; $('bdance').classList.toggle('on', on); $('bdance').textContent = on ? 'Stop dancing' : 'Dance'
  if (on && view.want < .5) view.want = 3.2
}
$('bdance').onclick = e => { e.currentTarget.blur(); setDance(!dancing) }
addEventListener('keydown', e => { if (walking && !typing() && e.code === 'KeyB') setDance(!dancing) })
function updateSelf() {
  if (!entered) return
  const v = choice === 'vrm' ? myVRM?.id || '' : ''
  const before = others.all.get(SELF)?.body
  const e = others.profile(SELF, { n: myName, g: gender, v, a: choice === 'vrm' ? '' : choice })
  e.tag.visible = false; e.body.userData.dancing = dancing
  if (v && e.body !== before) parseVRM(myVRM.buf.slice(0)).then(vrm => others.wear(SELF, v, vrm)).catch(() => {})
}
let net = null, myName = ''
const clog = $('clog'), cin = $('cin')
function logLine(name, text, cls) {
  const d = document.createElement('div'); if (cls) d.className = cls
  if (name) { const b = document.createElement('b'); b.textContent = name; d.append(b) }
  d.append(document.createTextNode(text))
  clog.append(d); while (clog.children.length > 80) clog.firstChild.remove()
  clog.scrollTop = clog.scrollHeight
}
const updOnline = () => { $('online').textContent = `● ${net ? net.count() : 1} on the roof` }
function startNet() {
  net = createNet({
    profile(id, p, isNew) {
      const prevV = others.all.get(id)?.v
      others.profile(id, p); if (isNew) logLine('', `${p.n} is on the roof`, 'sys'); updOnline()
      if (p.v && p.v !== prevV) wearVRM(id, p.v)
    },
    vrm: (v, buf) => gotVRM(v, buf),
    pose: (id, q) => others.pose(id, q),
    chat(id, name, t) { logLine(name, t); others.say(id, t) },
    leave(id, name) { others.remove(id); logLine('', `${name} left`, 'sys'); updOnline() },
  })
  if (!net) {
    if ((startNet.tries = (startNet.tries || 0) + 1) < 4) { logLine('', 'Connecting…', 'sys'); setTimeout(startNet, 2500) }
    else logLine('', 'Could not connect: you are on the roof alone', 'sys')
    return
  }
  if (myVRM) net.shareVRM(myVRM.id, myVRM.buf)
  sendProfile()
  logLine('', 'Connected. Anyone who comes up will appear here.', 'sys')
}
function openChat() {
  if (document.pointerLockElement) document.exitPointerLock()
  keys.clear(); cin.focus()
}
addEventListener('keydown', e => {
  if (!walking || typing()) return
  if (e.code === 'KeyT' || e.code === 'Enter') { e.preventDefault(); openChat() }
})
cin.addEventListener('keydown', e => { if (e.key === 'Escape') { cin.value = ''; cin.blur() } e.stopPropagation() })
$('cform').onsubmit = e => {
  e.preventDefault()
  const t = cin.value; if (!t.trim()) { cin.blur(); return }
  const sent = net ? net.sendChat(t) : t.trim().slice(0, 160)
  if (!sent) return
  logLine(myName, sent, 'me'); cin.value = ''
  if (!isTouch) cin.blur()
}

let entered = false
$('enter').onclick = () => {
  if (entered) return; entered = true; $('enter').disabled = true
  myName = cleanName(pname.value) || 'Guest ' + Math.floor(100 + Math.random() * 900)
  localStorage.setItem('ag-n', cleanName(pname.value)); localStorage.setItem('ag-g', gender); localStorage.setItem('ag-a', choice); localStorage.setItem('ag-p', lastPreset)
  pname.blur()
  $('chat').classList.remove('hide')
  updateSelf()
  try { startNet() } catch (e) { console.warn('net', e) }
  try { audio = createAudio(); audio.setTrack(track); audio.start(); audio.setMuted(muted) } catch (e) { console.warn('audio', e) }
  $('intro').classList.add('out'); $('hud').classList.remove('hide')
  glide = { p0: camera.position.clone(), q0: camera.quaternion.clone(), k: 0, dur: 5 }
  if (isTouch) $('hint').textContent = 'Left thumb to walk · right thumb to look · View to see yourself'
  setTimeout(() => { $('hint').style.opacity = 0 }, 9000)
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); grade.uniforms.uRes.value.set(innerWidth, innerHeight)
})

// load the character models while the city builds; then dress the rooftop crowd with them too
const avatarsReady = loadAvatars().catch(e => console.warn('[skyline] avatars', e))
avatarsReady.then(() => drawPortraits(120, 168, (name, k, src) => {
  const c = document.querySelector(`#apick [data-a="${name}"] canvas`); c?.getContext('2d').drawImage(src, 0, 0, c.width, c.height)
})).catch(e => console.warn('[skyline] portraits', e))

/* ---------------- loop ---------------- */
const timer = new THREE.Timer(); timer.connect(document)
let frames = 0
const toMusic = new THREE.Vector3()
renderer.setAnimationLoop(() => {
  timer.update(); const dt = Math.min(timer.getDelta(), .05)
  ATM.uTime.value += dt
  if (walking) stepPlayer(dt)
  else if (glide) stepGlide(dt)
  else introCamera(dt)
  city.update(camera)
  const beat = audio ? audio.beat() : (Math.sin(ATM.uTime.value * Math.PI * 2 * 118 / 60) * .5 + .5) ** 8
  roof.update(ATM.uTime.value, beat, camera)
  if (audio && (walking || glide)) {
    toMusic.copy(roof.musicPos).sub(camera.position)
    const d = Math.hypot(toMusic.x, toMusic.z)
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
    const side = d > .01 ? (toMusic.x * right.x + toMusic.z * right.z) / d : 0
    const edge = EDGE + .5 - Math.max(Math.abs(camera.position.x), Math.abs(camera.position.z))
    audio.listen(d, side, Math.max(0, edge))
  }
  others.update(dt, ATM.uTime.value)
  if (walking) {
    others.pose(SELF, { x: player.x, z: player.z, yaw: player.body, m: !!player.moving, d: dancing })
    const me = others.all.get(SELF); if (me) me.body.visible = view.d > .5
  }
  if (net && walking) net.sendPose(player.x, player.z, player.body, keys.size > 0 || move.x !== 0 || move.y !== 0, dancing)
  grade.uniforms.uTime.value = ATM.uTime.value
  composer.render()
  if (++frames === 3) avatarsReady.then(() => { if (!entered) { $('enter').disabled = false; $('enter').textContent = 'Go up to the roof' } })
})
window.__roof = { camera, player, city, roof, scene, renderer, others, get net() { return net }, get audio() { return audio } }
addEventListener('pagehide', () => net?.leave())
