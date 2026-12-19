// Generated in the browser, nothing pre-recorded: ten looping tracks from the bar's speakers, and the city
// below (wind and a low hum). Volume, tone and panning follow where you stand. Each track is a recipe
// (tempo, chords, drum and bass patterns, instrument styles) played by one small step sequencer.
// Patterns are 16 steps a bar. Hats: '-' soft, 'x' closed, 'o' open, 'O' open on odd bars.
// Bass: 'a' root+12, 'v' root+12 (root+7 on odd bars), 'R' root, 'o' root+24, 'f' root+19, '5' root+7.
export const TRACKS = [
  { name: 'Last Light', genre: 'Deep House', bpm: 118, swing: 0,
    chords: [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [55, 59, 62, 64, 69]], roots: [33, 29, 36, 31],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '.-x-.-x-.-x-.-O-',
    bass: '..a...a...a...v.', bassStyle: 'pluck', bassLen: 1.8,
    pad: { wave: 'sawtooth', vol: .05 }, stab: { pat: '...x..x....x....', every: 2, from: 4 } },
  { name: 'Velvet Hour', genre: 'Deep House', bpm: 121, swing: .08,
    chords: [[50, 53, 57, 60, 64], [55, 58, 62, 65, 69], [46, 50, 53, 57, 62], [45, 52, 55, 57, 61]], roots: [26, 31, 34, 33],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '.-x-.-x-.-x-.-o-',
    bass: 'R.a...a..a..a...', bassStyle: 'pluck', bassLen: 1.6,
    pad: { wave: 'triangle', vol: .06 }, keys: { pat: '..x....x..x.....', len: .6, from: 2 } },
  { name: 'Steel Pulse', genre: 'Techno', bpm: 128, swing: 0, kickStyle: 'techno', clapStyle: 'rim',
    chords: [[53, 56, 60], [53, 56, 60], [56, 60, 63], [51, 55, 58]], roots: [29, 29, 32, 27],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '--o---o---o---o-',
    bass: '..a...a...a...a.', bassStyle: 'rumble', bassLen: 1.4,
    pad: { wave: 'sawtooth', vol: .022, lo: 300, hi: 900 },
    acid: { notes: [0, null, 12, 0, null, 3, 0, null, 15, null, 0, 7, null, 0, 10, null], from: 4 } },
  { name: 'Night Signal', genre: 'Melodic Techno', bpm: 124, swing: 0, kickStyle: 'techno',
    chords: [[52, 55, 59, 64], [48, 52, 55, 59], [55, 59, 62, 67], [50, 54, 57, 62]], roots: [28, 24, 31, 26],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '--x---x---x---x-',
    bass: '.aaa.aaa.aaa.aaa', bassStyle: 'rumble', bassLen: .9,
    pad: { wave: 'sawtooth', vol: .04 }, arp: { rate: 1, wave: 'sawtooth', vol: .05, oct: 12, from: 2 } },
  { name: 'Slow Neon', genre: 'Lo-fi Chill', bpm: 84, swing: .2, kickStyle: 'soft', clapStyle: 'snare', crackle: true, breakdown: false,
    chords: [[53, 57, 60, 64, 67], [52, 55, 59, 62], [50, 53, 57, 60, 64], [48, 52, 55, 59, 62]], roots: [29, 28, 26, 24],
    kick: 'x.....x...x.....', clap: '....x.......x...', hat: '--x---x--x-x--x-',
    bass: 'R.....R...R.....', bassStyle: 'sub', bassLen: 4,
    pad: { wave: 'sine', vol: .03 }, keys: { pat: 'x......x........', len: 1.6 } },
  { name: 'Cloud Deck', genre: 'Ambient Chill', bpm: 92, swing: .1, kickStyle: 'soft', breakdown: false,
    chords: [[50, 54, 57, 61, 64], [47, 50, 54, 57, 61], [43, 47, 50, 54, 57], [45, 49, 52, 57, 59]], roots: [26, 23, 31, 33],
    kick: 'x...............', kickFrom: 4, shaker: '--x---x---x---x-',
    bass: 'R...............', bassStyle: 'sub', bassLen: 14,
    pad: { wave: 'triangle', vol: .07 }, arp: { rate: 2, wave: 'sine', vol: .07, oct: 12 } },
  { name: 'Mirror Ball', genre: 'Nu-Disco', bpm: 116, swing: .05,
    chords: [[60, 63, 67, 70], [53, 56, 60, 63], [56, 60, 63, 67], [55, 58, 62, 65]], roots: [24, 29, 32, 31],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '-xo--xo--xo--xo-',
    bass: 'a.o.a.o.a.o.a.o.', bassStyle: 'octave', bassLen: 1.4,
    pad: { wave: 'sawtooth', vol: .035 }, stab: { pat: '...x..x...x.....', every: 1, from: 2, wave: 'sawtooth' } },
  { name: 'Southbank', genre: 'UK Garage', bpm: 132, swing: .18, clapStyle: 'rim',
    chords: [[55, 58, 62, 65, 69], [48, 51, 55, 58, 62], [51, 55, 58, 62], [50, 55, 57, 60]], roots: [31, 24, 27, 26],
    kick: 'x.........x.....', clap: '....x.......x...', hat: '-x-x-xo--x-x-xo-',
    bass: 'a..a......a..5..', bassStyle: 'sub', bassLen: 2.5,
    pad: { wave: 'triangle', vol: .03 }, stab: { pat: '..x....x..x.....', every: 1, from: 2, wave: 'square' } },
  { name: 'Low Tide', genre: 'Trip-hop', bpm: 88, swing: .12, kickStyle: 'soft', clapStyle: 'snare', crackle: true,
    chords: [[48, 51, 55, 58, 62], [44, 48, 51, 55, 60], [41, 44, 48, 51, 55], [43, 47, 50, 53, 56]], roots: [24, 20, 29, 31],
    kick: 'x......x..x.....', clap: '........x.......', hat: '-.x.-.x.-.x.-.x.',
    bass: 'R......R..R.....', bassStyle: 'sub', bassLen: 5,
    pad: { wave: 'sawtooth', vol: .03, lo: 260, hi: 900 }, keys: { pat: '....x.........x.', len: 1.2, from: 2 } },
  { name: 'Altitude', genre: 'Progressive Trance', bpm: 126, swing: 0,
    chords: [[47, 50, 54, 59], [43, 47, 50, 55], [50, 54, 57, 62], [45, 49, 52, 57]], roots: [23, 19, 26, 21],
    kick: 'x...x...x...x...', clap: '....x.......x...', hat: '--o---o---o---o-',
    bass: '.aaa.aaa.aaa.aaa', bassStyle: 'pluck', bassLen: .9,
    pad: { wave: 'sawtooth', vol: .045, lo: 600, hi: 2400 }, arp: { rate: 1, wave: 'square', vol: .04, oct: 24, from: 4 } },
]

export function createAudio() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3
  const master = ctx.createGain(); master.gain.value = .9
  master.connect(out).connect(ctx.destination)
  const meter = ctx.createAnalyser(); meter.fftSize = 2048; // music level before the mute, for checks

  // music bus: distance gain -> lowpass (muffled far away) -> pan
  const music = ctx.createGain(), dist = ctx.createGain(), lp = ctx.createBiquadFilter(), pan = ctx.createStereoPanner()
  lp.type = 'lowpass'; lp.frequency.value = 16000; lp.Q.value = .5
  music.connect(dist).connect(lp).connect(pan).connect(master); pan.connect(meter)

  // open-air reverb
  const rev = ctx.createConvolver(), revGain = ctx.createGain(); revGain.gain.value = .32
  {
    const len = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) }
    rev.buffer = b
  }
  rev.connect(revGain).connect(dist)
  // dotted-eighth echo for arps and keys (time set per track)
  const echo = ctx.createDelay(2), echoFb = ctx.createGain(), echoWet = ctx.createGain(), echoLp = ctx.createBiquadFilter()
  echoFb.gain.value = .38; echoWet.gain.value = .3; echoLp.type = 'lowpass'; echoLp.frequency.value = 3200
  echo.connect(echoLp).connect(echoFb).connect(echo); echoLp.connect(echoWet).connect(dist)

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

  const N = f => 440 * Math.pow(2, (f - 69) / 12)
  const osc = (type, f, t, d, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + d); return o }
  const burst = (t, d, to) => { const s = ctx.createBufferSource(); s.buffer = noise; s.connect(to); s.start(t, Math.random()); s.stop(t + d) }
  const env = (t, peak, a, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.001, t + a + d); return g }

  /* ---------- instruments ---------- */
  function kick(t, style, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    const [f0, f1, drop, dec, vol] = style === 'techno' ? [175, 42, .1, .5, 1.05] : style === 'soft' ? [120, 48, .1, .34, .8] : [150, 44, .13, .42, .95]
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + drop)
    g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(.001, t + dec)
    o.connect(g).connect(music); o.start(t); o.stop(t + dec + .03)
    if (style === 'techno') { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; const c = env(t, .12, .001, .02); f.connect(c).connect(music); burst(t, .03, f) }
  }
  function hat(t, open, v) {
    const f = ctx.createBiquadFilter(), d = open ? .22 : .045
    f.type = 'highpass'; f.frequency.value = 7600
    const g = ctx.createGain(); g.gain.setValueAtTime(.16 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + d)
    f.connect(g).connect(music); burst(t, d + .02, f)
  }
  function shaker(t, v) {
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 6200; f.Q.value = 1.2
    const g = env(t, .09 * v, .012, .05); f.connect(g).connect(music); burst(t, .08, f)
  }
  function clap(t, style) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    if (style === 'rim') {
      f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 2
      g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .05)
      f.connect(g).connect(music); burst(t, .06, f)
      const tg = env(t, .12, .001, .03); g.connect(rev); osc('triangle', 420, t, .05, tg); tg.connect(music)
      return
    }
    if (style === 'snare') {
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .7
      g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .22)
      f.connect(g); g.connect(music); g.connect(rev); burst(t, .25, f)
      const tg = env(t, .18, .002, .08); osc('triangle', 190, t, .12, tg); tg.connect(music)
      return
    }
    f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = .9
    g.gain.setValueAtTime(0, t)
    for (let k = 0; k < 3; k++) { g.gain.linearRampToValueAtTime(.32, t + k * .011 + .002); g.gain.linearRampToValueAtTime(.08, t + k * .011 + .009) }
    g.gain.exponentialRampToValueAtTime(.001, t + .2)
    f.connect(g); g.connect(music); g.connect(rev); burst(t, .24, f)
  }
  function bass(t, note, d, style) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'
    if (style === 'sub') {
      f.frequency.value = 420
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .02); g.gain.setValueAtTime(.3, t + d * .6); g.gain.exponentialRampToValueAtTime(.001, t + d)
      osc('sine', N(note - 12), t, d + .05, f); const h = ctx.createGain(); h.gain.value = .25; h.connect(f); osc('triangle', N(note), t, d + .05, h)
    } else if (style === 'rumble') {
      f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(120, t + d)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.4, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d)
      osc('sine', N(note - 12), t, d + .05, f); osc('triangle', N(note - 12), t, d + .05, f)
    } else if (style === 'octave') {
      f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(380, t + d); f.Q.value = 3
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + d)
      osc('sawtooth', N(note), t, d + .05, f); osc('square', N(note) * 1.003, t, d + .05, f)
    } else {                                          // pluck (the original deep-house bass)
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + d)
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d)
      osc('triangle', N(note), t, d + .05, f); osc('sine', N(note - 12), t, d + .05, f)
    }
    f.connect(g).connect(music)
  }
  function acid(t, note, d, accent) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'; f.Q.value = 13
    f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(accent ? 2600 : 1500, t + .015); f.frequency.exponentialRampToValueAtTime(320, t + d)
    g.gain.setValueAtTime(accent ? .13 : .09, t); g.gain.exponentialRampToValueAtTime(.001, t + d + .05)
    osc('sawtooth', N(note), t, d + .08, f); f.connect(g); g.connect(music); g.connect(echo)
  }
  function pad(t, notes, d, p) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), lo = p.lo || 500, hi = p.hi || 1500, v = p.vol
    f.type = 'lowpass'; f.frequency.setValueAtTime(lo, t); f.frequency.linearRampToValueAtTime(hi, t + d * .5); f.frequency.linearRampToValueAtTime(lo * 1.4, t + d)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); g.gain.setValueAtTime(v, t + d - .4); g.gain.linearRampToValueAtTime(0, t + d + .3)
    f.connect(g); g.connect(music); g.connect(rev)
    for (const n of notes) for (const det of [-7, 7]) { const o = osc(p.wave, N(n), t, d + .4, f); o.detune.value = det }
  }
  function stab(t, notes, wave = 'square') {
    const f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(400, t + .25)
    g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .3)
    f.connect(g); g.connect(music); g.connect(rev)
    for (const n of notes) osc(wave, N(n + 12), t, .32, f)
  }
  function keys(t, notes, d) {                        // soft electric-piano chord
    const g = ctx.createGain(), f = ctx.createBiquadFilter()
    f.type = 'lowpass'; f.frequency.value = 2200
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d)
    f.connect(g); g.connect(music); g.connect(rev); g.connect(echo)
    for (const n of notes) { osc('sine', N(n + 12), t, d + .05, f); const h = ctx.createGain(); h.gain.value = .3; h.connect(f); osc('triangle', N(n + 24), t, d * .5, h) }
  }
  function pluck(t, note, wave, v) {
    const f = ctx.createBiquadFilter(), g = env(t, v, .004, .22)
    f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + .2)
    osc(wave, N(note), t, .3, f); f.connect(g); g.connect(music); g.connect(echo)
  }
  function crackle(t) {
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2400
    const g = env(t, .05 + Math.random() * .05, .0005, .004); f.connect(g).connect(music); burst(t, .01, f)
  }

  /* ---------- the sequencer ---------- */
  let ti = 0, T = TRACKS[0], pending = -1
  let step = 0, next = 0, running = false
  const pulses = []
  const STEP = () => 60 / T.bpm / 4
  const BASS = { a: 12, R: 0, o: 24, f: 19, 5: 7 }
  function use(i) { ti = i; T = TRACKS[i]; step = 0; echo.delayTime.setValueAtTime(60 / T.bpm * .75, ctx.currentTime) }
  use(0)
  function play(t, s, bar) {
    const phrase = bar % 16, ci = bar % 4, ch = T.chords[ci], root = T.roots[ci], st = STEP()
    const brk = T.breakdown !== false && phrase >= 12 && phrase < 14
    if (s === 0 && T.pad) pad(t, ch, st * 16, T.pad)
    const k = T.kick?.[s] === 'x' && !brk && phrase >= (T.kickFrom || 0)
    if (k) kick(t, T.kickStyle)
    if (s % 4 === 0) pulses.push([t, k ? 1 : .4])
    const h = T.hat?.[s]
    if (h === '-' && !brk) hat(t, false, .35)
    else if (h === 'x' || h === 'o' || h === 'O') hat(t, h === 'o' || (h === 'O' && bar % 2 === 1), brk ? .5 : 1)
    if (T.shaker?.[s] && T.shaker[s] !== '.') shaker(t, T.shaker[s] === 'x' ? 1 : .5)
    if (!brk && T.clap?.[s] === 'x') clap(t, T.clapStyle)
    const b = T.bass?.[s]
    if (!brk && b && b !== '.') bass(t, root + (b === 'v' ? (bar % 2 ? 7 : 12) : BASS[b]), st * T.bassLen, T.bassStyle)
    if (T.stab && phrase >= (T.stab.from || 0) && bar % (T.stab.every || 1) === 0 && T.stab.pat[s] === 'x') stab(t, ch.slice(1, 4), T.stab.wave)
    if (T.keys && phrase >= (T.keys.from || 0) && T.keys.pat[s] === 'x') keys(t, ch, st * 4 * T.keys.len)
    if (T.acid && phrase >= (T.acid.from || 0) && !brk) { const n = T.acid.notes[s]; if (n !== null) acid(t, root + 24 + n, st * .9, s % 4 === 2) }
    if (T.arp && phrase >= (T.arp.from || 0) && s % T.arp.rate === 0) {
      const seq = [...ch, ...ch.slice(1, -1).reverse()], n = seq[(step / T.arp.rate | 0) % seq.length]
      pluck(t, n + (T.arp.oct || 0), T.arp.wave, T.arp.vol * (s % 4 === 0 ? 1 : .7))
    }
    if (T.crackle && Math.random() < .3) crackle(t + Math.random() * st)
  }
  function schedule() {
    while (next < ctx.currentTime + .15) {
      if (step % 16 === 0 && pending >= 0) { use(pending); pending = -1 }    // change tracks on a bar line
      const bar = Math.floor(step / 16), s = step % 16
      play(next + (s % 2 ? T.swing * STEP() : 0), s, bar)
      step++; next += STEP()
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
    // switch track: from the next bar, or right away (before it has started)
    setTrack(i) { if (!TRACKS[i] || (i === ti && pending < 0)) return; if (running) pending = i; else use(i) },
    track: () => (pending >= 0 ? pending : ti),
    // d = metres from the speakers, side = -1..1 (left/right), edge = metres from the railing
    listen(d, side, edge) {
      const t = ctx.currentTime
      dist.gain.setTargetAtTime(Math.max(.16, 1 / (1 + Math.pow(d / 9, 2) * .6)), t, .1)
      lp.frequency.setTargetAtTime(Math.max(900, 16000 * Math.exp(-d / 11)), t, .1)
      pan.pan.setTargetAtTime(Math.max(-.85, Math.min(.85, side * Math.min(1, d / 5))), t, .1)
      amb.gain.setTargetAtTime(.06 + .34 * Math.exp(-edge / 3.5), t, .3)
    },
    // loudness of what is playing right now (RMS, 0..1)
    level() { const d = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(d); let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / d.length) },
    // 0..1, peaks on each beat (strongest on the kick drum)
    beat() {
      const t = ctx.currentTime
      while (pulses.length > 1 && pulses[1][0] <= t) pulses.shift()
      if (!pulses.length || pulses[0][0] > t) return 0
      return Math.exp(-(t - pulses[0][0]) * 9) * pulses[0][1]
    },
  }
}
