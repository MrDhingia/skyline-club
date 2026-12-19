// Generated in the browser: a mellow 118 BPM deep-house loop from the bar's speakers,
// and the city below (wind and a low hum). Volume, tone and panning follow where you stand.
export function createAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3
  const master = ctx.createGain(); master.gain.value = .9
  master.connect(out).connect(ctx.destination)

  // music bus: distance gain -> lowpass (muffled far away) -> pan
  const music = ctx.createGain(), dist = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner()
  lp.type = 'lowpass'; lp.frequency.value = 16000; lp.Q.value = .5
  music.connect(dist).connect(lp).connect(pan).connect(master)

  // open-air reverb
  const rev = ctx.createConvolver(), revGain = ctx.createGain(); revGain.gain.value = .32
  {
    const len = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) }
    rev.buffer = b
  }
  rev.connect(revGain).connect(dist)

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }

  // city ambience: brown noise (wind / distant traffic) + a low hum
  const amb = ctx.createGain(); amb.gain.value = .1; amb.connect(master)
  {
    const len = ctx.sampleRate * 6, b = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2 } }
    const src = ctx.createBufferSource(); src.buffer = b; src.loop = true
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = .07; lfoG.gain.value = 220
    lfo.connect(lfoG).connect(f.frequency); lfo.start()
    src.connect(f).connect(amb); src.start()
    const hum = ctx.createOscillator(), humG = ctx.createGain(); hum.type = 'sine'; hum.frequency.value = 55; humG.gain.value = .05
    hum.connect(humG).connect(amb); hum.start()
  }

  const BPM = 118, BEAT = 60 / BPM, STEP = BEAT / 4
  const N = f => 440 * Math.pow(2, (f - 69) / 12)
  // Am9 – Fmaj7 – Cmaj7 – G6sus  (midi notes)
  const CHORDS = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [55, 59, 62, 64, 69]]
  const ROOTS = [33, 29, 36, 31]

  function kick(t, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .13)
    g.gain.setValueAtTime(.95 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .42)
    o.connect(g).connect(music); o.start(t); o.stop(t + .45)
  }
  function hat(t, open = false, v = 1) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 7600
    const d = open ? .22 : .045
    g.gain.setValueAtTime(.16 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + d)
    s.connect(f).connect(g).connect(music); s.start(t, Math.random()); s.stop(t + d + .02)
  }
  function clap(t) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = .9
    g.gain.setValueAtTime(0, t)
    for (let k = 0; k < 3; k++) { g.gain.linearRampToValueAtTime(.32, t + k * .011 + .002); g.gain.linearRampToValueAtTime(.08, t + k * .011 + .009) }
    g.gain.exponentialRampToValueAtTime(.001, t + .2)
    s.connect(f).connect(g); g.connect(music); g.connect(rev); s.start(t, Math.random()); s.stop(t + .24)
  }
  function bass(t, note, d) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = N(note); o2.frequency.value = N(note - 12)
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + d)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d)
    o.connect(f); o2.connect(f); f.connect(g).connect(music)
    o.start(t); o2.start(t); o.stop(t + d + .05); o2.stop(t + d + .05)
  }
  function pad(t, notes, d) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + d * .5); f.frequency.linearRampToValueAtTime(700, t + d)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .5); g.gain.setValueAtTime(.05, t + d - .4); g.gain.linearRampToValueAtTime(0, t + d + .3)
    f.connect(g); g.connect(music); g.connect(rev)
    for (const n of notes) for (const det of [-7, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = det
      o.connect(f); o.start(t); o.stop(t + d + .4)
    }
  }
  function stab(t, notes) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + .25)
    g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .3)
    f.connect(g); g.connect(music); g.connect(rev)
    for (const n of notes) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = N(n + 12); o.connect(f); o.start(t); o.stop(t + .32) }
  }

  let step = 0, next = 0, running = false
  const kicks = []
  function schedule() {
    while (next < ctx.currentTime + .15) {
      const bar = Math.floor(step / 16), s = step % 16, phrase = bar % 16, ci = bar % 4
      const breakdown = phrase >= 12 && phrase < 14
      if (s === 0) pad(next, CHORDS[ci], BEAT * 4)
      if (!breakdown && s % 4 === 0) { kick(next); kicks.push(next) }
      if (s % 4 === 2) hat(next, s === 14 && bar % 2 === 1, breakdown ? .5 : 1)
      if (!breakdown && s % 2 === 1) hat(next, false, .35)
      if (!breakdown && (s === 4 || s === 12)) clap(next)
      if (!breakdown && [2, 6, 10, 14].includes(s)) bass(next, ROOTS[ci] + (s === 14 && bar % 2 ? 7 : 12), STEP * 1.8)
      if (phrase >= 4 && [3, 6, 11].includes(s) && bar % 2 === 0) stab(next, CHORDS[ci].slice(1, 4))
      step++; next += STEP
    }
  }
  let timer = null
  return {
    ctx,
    start() {
      if (running) return; running = true
      ctx.resume(); next = ctx.currentTime + .1
      timer = setInterval(schedule, 25)
    },
    setMuted(m) { master.gain.setTargetAtTime(m ? 0 : .9, ctx.currentTime, .15) },
    // d = metres from the speakers, side = -1..1 (left/right), edge = metres from the railing
    listen(d, side, edge) {
      const t = ctx.currentTime
      dist.gain.setTargetAtTime(Math.max(.16, 1 / (1 + Math.pow(d / 9, 2) * .6)), t, .1)
      lp.frequency.setTargetAtTime(Math.max(900, 16000 * Math.exp(-d / 11)), t, .1)
      pan.pan.setTargetAtTime(Math.max(-.85, Math.min(.85, side * Math.min(1, d / 5))), t, .1)
      amb.gain.setTargetAtTime(.06 + .34 * Math.exp(-edge / 3.5), t, .3)
    },
    // 0..1, peaks on each kick drum
    beat() {
      const t = ctx.currentTime
      while (kicks.length > 1 && kicks[1] <= t) kicks.shift()
      if (!kicks.length || kicks[0] > t) return 0
      return Math.exp(-(t - kicks[0]) * 9)
    },
  }
}
