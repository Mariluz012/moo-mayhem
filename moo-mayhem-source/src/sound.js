// Small mono samples, synthesized once and reused. All times here are seconds.
const RATE = 24000
const TAU = Math.PI * 2
const { sin, exp, min, round } = Math
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
const yieldToGame = () => new Promise(resolve => setTimeout(resolve, 0))

function sample(seconds) {
  return new Float32Array(Math.ceil(seconds * RATE))
}

function layer(out, delay, length, amp, waveform, attack = .002) {
  const start = round(delay * RATE)
  const count = min(out.length - start, round(length * RATE))
  for (let i = 0; i < count; i++) {
    const t = i / RATE
    const u = i / count
    out[start + i] += amp * min(1, t / attack) * (1 - u) ** 2 * waveform(t, u)
  }
}

// A quick exponential pitch glide gives the blaster and jumps a springy attack.
function glide(out, delay, length, amp, high, low = high, bend = .024) {
  layer(out, delay, length, amp, t => {
    const phase = TAU * (low * t + (high - low) * bend * (1 - exp(-t / bend)))
    return sin(phase) + .18 * sin(2 * phase)
  })
}

function rustle(out, delay, length, amp, cutoff) {
  let smooth = 0, bass = 0
  layer(out, delay, length, amp, () => {
    smooth += cutoff * (Math.random() * 2 - 1 - smooth)
    bass += cutoff * .19 * (smooth - bass)
    return (smooth - bass) / Math.sqrt(cutoff)
  })
}

function riff(out, notes, step, amp) {
  notes.forEach((key, i) => {
    const f = hz(key)
    const t = i * step
    const length = i === notes.length - 1 ? step * 5 : step * 2.5
    glide(out, t, length, amp, f)
    glide(out, t + .009, length, amp * .37, 2.006 * f)
    glide(out, t + step * 1.5, length, amp * .18, f)
  })
}

const effects = {
  click(out) {
    glide(out, 0, .072, .27, 590, 920)
    glide(out, .032, .086, .15, 1175)
  },
  fire(out) {
    glide(out, 0, .145, .46, 335, 84, .019)
    rustle(out, .002, .086, .27, .55)
    glide(out, .022, .086, .17, 385, 840, .052)
  },
  hook(out) {
    rustle(out,0,.14,.3,.54)
    glide(out,0,.18,.25,1300,230,.048)
    for(let i=0;i<6;i++)glide(out,.1+i*.039,.04,.14,270+i*53,180)
  },
  warp(out) {
    glide(out,0,.34,.23,145,950,.17)
    glide(out,.06,.43,.17,325,96,.13)
    rustle(out,.04,.31,.13,.16)
  },
  kickback(out) {
    effects.blast(out)
    glide(out,.02,.25,.29,141,42,.044)
    rustle(out,.12,.24,.21,.1)
  },
  blast(out) {
    glide(out, 0, .33, .54, 234, 56)
    rustle(out, 0, .23, .55, .34)
    rustle(out, .043, .38, .28, .083)
    glide(out, .026, .22, .21, 540, 118, .06)
    rustle(out, .28, .075, .25, .61)
    glide(out, .314, .089, .29, 173, 98)
  },
  honey(out) {
    // A weighty thump with a spring buzz and two sticky bubble pops.
    glide(out, 0, .42, .5, 242, 47, .039)
    rustle(out, .003, .28, .36, .22)
    layer(out, .021, .31, .15, t => {
      const p = TAU * (165 * t + 2.8 * (1 - exp(-24 * t))) + .43 * sin(118 * t)
      return sin(p) + .34 * sin(3 * p) + .12 * sin(6 * p)
    })
    glide(out, .171, .112, .24, 164, 516, .03)
    glide(out, .242, .109, .17, 220, 670, .024)
  },
  storm(out) {
    // The snap is followed by a decaying electric whistle.
    rustle(out, 0, .074, .42, .71)
    glide(out, 0, .206, .31, 1235, 128, .041)
    glide(out, .005, .31, .31, 198, 64)
    layer(out, .018, .323, .175, t =>
      sin(TAU * (373 * t + 18 * (1 - exp(-21 * t))) + 2.6 * sin(TAU * 93 * t)))
    for (const t of [.052,.092,.146]) rustle(out, t, .037, .17, .89)
  },
  frost(out) {
    // Heavy pressure release, crackling ice and a crystalline descending echo.
    glide(out, 0, .41, .41, 312, 54, .026)
    rustle(out, .003, .36, .31, .12)
    glide(out, .01, .28, .2, 874, 117, .048)
    for(const t of [.018,.049,.082,.14,.23])rustle(out,t,.073,.16,.7)
    for(const [i,key] of [90,85,78].entries()){
      const offset=.041+i*.049;
      glide(out,offset,.39,.105,hz(key))
      glide(out,offset+.012,.25,.048,hz(key)*2.015)
    }
  },
  dash(out) {
    // Swell into the dash, then leave a short airy tail.
    rustle(out, 0, .36, .32, .15)
    glide(out, 0, .19, .24, 86, 352, .075)
    glide(out, .047, .32, .16, 572, 78, .083)
    rustle(out, .056, .21, .13, .48)
  },
  guard(out) {
    // A rising, glassy chord over a low swell that marks the opening shield.
    glide(out, 0, .45, .21, 125, 247, .054)
    for (const [i, note] of [64, 71, 78, 83].entries()) {
      const f = hz(note), at = i * .046
      glide(out, at, .56, .145, f * .94, f, .013)
      glide(out, at, .38, .061, f * 2.004)
    }
    rustle(out, 0, .32, .11, .26)
  },
  reflect(out) {
    // Pair the snap of impact with an upward ping, short enough for volleys.
    rustle(out, 0, .042, .18, .76)
    glide(out, 0, .115, .23, 355, 1180, .022)
    glide(out, .012, .24, .14, 1479)
    glide(out, .024, .17, .052, 2220)
  },
  reload(out) {
    for (let i = 0; i < 4; i++) {
      const f = 195 + i * 48
      glide(out, .105 * i, .16, .23, f, f * 2, .06)
    }
    rustle(out, .41, .12, .22, .44)
    glide(out, .54, .11, .31, 335, 148)
    rustle(out, .54, .07, .25, .82)
  },
  hit(out) {
    rustle(out, 0, .058, .26, .75)
    glide(out, 0, .072, .24, 1250, 425, .012)
    glide(out, .012, .109, .16, 185, 122)
  },
  pop(out) {
    glide(out, 0, .09, .34, 136, 650)
    riff(out, [79, 86], .058, .21)
  },
  ouch(out) {
    rustle(out, 0, .21, .29, .16)
    glide(out, 0, .36, .42, 252, 68, .09)
    glide(out, .022, .27, .24, 285, 83, .078)
  },
  moo(out) {
    // Bend the fundamental up, hold a resonant vowel, then fall away.
    let p = 0
    for (let i = 0; i < RATE; i++) {
      const t = i / RATE
      const f = 96 + 63 * min(1, t / .17) - 78 * min(1, Math.max(0, t - .38) / .54)
      p += TAU * (f + 2.7 * sin(TAU * 5 * t)) / RATE
      const envelope = min(1, t * 14, (1 - t) * 1.9)
      out[i] += envelope * (.26 * sin(p) + .23 * sin(2 * p) + .14 * sin(3 * p)
        + .062 * sin(5 * p) + .038 * sin(6 * p) + .026 * sin(7 * p))
    }
    glide(out, 0, .6, .35, 165, 49)
    rustle(out, 0, .75, .28, .055)
  },
  jump(out) {
    glide(out, 0, .24, .22, 150, 485, .105)
    rustle(out, 0, .12, .12, .16)
  },
  heal(out) { riff(out, [76, 79, 84], .078, .23) },
  wave(out) { riff(out, [62, 67, 71, 74], .097, .24) },
  victory(out) {
    riff(out, [67, 71, 74, 79, 74, 76, 79], .136, .28)
    riff(out, [55, 59, 62, 67, 62, 64, 67], .136, .18)
  },
  defeat(out) { riff(out, [64, 62, 59, 58, 52], .2, .3) },
  toss(out) {
    rustle(out, 0, .29, .2, .12)
    glide(out, 0, .215, .17, 430, 232, .098)
  }
}

// Eight swung eighth notes per bar. Zero leaves a rest between calls.
const melody = [
  [71, 0, 74, 76, 74, 0, 71, 69], [67, 0, 0, 69, 71, 0, 0, 0],
  [72, 0, 76, 79, 76, 0, 72, 0], [71, 69, 67, 0, 0, 0, 0, 0],
  [71, 0, 74, 76, 79, 0, 76, 74], [72, 0, 69, 0, 66, 0, 69, 0],
  [67, 0, 0, 71, 69, 0, 66, 0],  [67, 0, 0, 0, 0, 0, 0, 0],
  [76, 0, 76, 74, 72, 0, 67, 0], [69, 72, 76, 0, 0, 0, 0, 0],
  [74, 0, 74, 71, 67, 0, 69, 0], [71, 74, 79, 0, 0, 0, 0, 0],
  [76, 0, 74, 71, 67, 0, 64, 0], [66, 0, 69, 0, 72, 0, 74, 0],
  [71, 0, 67, 0, 69, 72, 74, 0], [79, 0, 0, 0, 0, 0, 0, 0]
]
// Alternating bass followed by three strings for the off-beat strum.
const chords = {
  G: [43, 38, 59, 62, 67], C: [48, 43, 60, 64, 67],
  D: [50, 45, 57, 62, 66], E: [40, 47, 59, 64, 67]
}

// A straight gallop in E minor for Boss Rush, with a higher answering phrase
// and a two-bar dominant turnaround. Both scores share the sample mixer.
const rushMelody = [
  [64, 0, 71, 67, 0, 64, 66, 67], [71, 0, 0, 74, 71, 0, 67, 0],
  [72, 0, 67, 64, 0, 67, 71, 72], [75, 0, 71, 0, 66, 0, 0, 0],
  [64, 0, 71, 67, 0, 71, 76, 74], [72, 0, 0, 67, 71, 72, 0, 0],
  [69, 0, 72, 76, 0, 72, 71, 69], [66, 0, 75, 0, 71, 0, 0, 0],
  [76, 0, 0, 79, 76, 0, 72, 74], [71, 0, 74, 0, 79, 0, 0, 0],
  [78, 0, 0, 81, 78, 0, 74, 78], [79, 0, 76, 0, 71, 0, 0, 0],
  [72, 0, 76, 79, 0, 76, 74, 72], [69, 0, 72, 76, 0, 72, 71, 69],
  [71, 0, 0, 66, 71, 0, 75, 78], [75, 0, 71, 0, 66, 0, 0, 63]
]
const rushChords = {
  ...chords, C: [36, 43, 60, 64, 67], D: [38, 45, 57, 62, 66],
  A: [45, 40, 57, 60, 64], B: [35, 42, 59, 63, 69]
}

async function tune(mode) {
  const play = mode === 'play', rush = mode === 'rush'
  const step = 30 / (rush ? 162 : play ? 138 : 108)
  const bars = play ? 32 : 16
  const music = sample(bars * 8 * step)
  const notes = new Map()
  function instrument(kind, key) {
    const id = kind + key
    if (notes.has(id)) return notes.get(id)
    const f = hz(key)
    const out = sample(step * 2.4)
    if (kind === 'bass') glide(out, 0, step * 2.15, .088, f * 1.04, f)
    if (kind === 'pluck') {
      glide(out, 0, step * 1.53, .076, f * 1.035, f)
      glide(out, 0, step * .84, .024, f * 2)
    }
    if (kind === 'string') {
      glide(out, 0, step * .96, .023, f)
      glide(out, 0, step * .67, .012, f * 2.008)
    }
    if (kind === 'lead') {
      layer(out, 0, step * 2.4, .05, t => {
        const p = TAU * f * (t + .00047 * exp(-t * 51)) + .22 * sin(34 * t)
        return sin(p) + .21 * sin(3 * p) + .1 * sin(5 * p)
      }, .011)
    }
    notes.set(id, out)
    return out
  }

  const kick = sample(.21), hat = sample(.082), snare = sample(.18)
  glide(kick, 0, .21, .088, 139, 54)
  rustle(hat, 0, .082, .031, .92)
  rustle(snare, 0, .18, .064, .7)
  glide(snare, 0, .12, .037, 254, 173)

  // Mix across the loop boundary so any last notes ring out on the downbeat.
  function mix(voice, beat, gain = 1) {
    let position = round(beat * step * RATE) % music.length
    for (let i = 0; i < voice.length; i++) {
      music[position++] += gain * voice[i]
      if (position === music.length) position = 0
    }
  }
  let sliceStart = performance.now()
  for (let bar = 0; bar < bars; bar++) {
    if (performance.now() - sliceStart > 5) {
      await yieldToGame()
      sliceStart = performance.now()
    }
    const index = bar % 16
    const chord = rush ? rushChords['EECBECABCGDECABB'[index]] : chords['GGCGGDGGCCGGEDGG'[index]]
    for (let i = 0; i < 8; i++) {
      const at = bar * 8 + i + (i % 2 && !rush ? .13 : 0)
      if (rush) {
        const bass = instrument('pluck', chord[i === 3 || i === 7 ? 1 : 0])
        mix(bass, at, i % 2 ? .69 : 1)
        if (i % 4 === 1) mix(bass, at + .5, .52)
        if (i % 4 === 0 || i === 3) mix(kick, at, i === 3 ? .65 : 1)
        if (i % 4 === 2) mix(snare, at)
        mix(hat, at, i % 2 ? .85 : .39)
        if (i === 1 || i === 4 || i === 7) {
          for (let j = 0; j < 3; j++) mix(instrument('string', chord[2 + j]), at + j * .024)
        }
        const key = rushMelody[index][i]
        if (key) {
          const voice = instrument('lead', key)
          mix(voice, at)
          mix(voice, at + 1.5, .13)
        }
        if (index % 8 === 7 && i >= 5) {
          mix(snare, at + .5, (i - 3) * .18)
        }
        continue
      }
      const harmony = index % 8 === 6 && i >= 4 ? chords.D : chord
      if (i % 2 === 0) {
        mix(instrument('bass', harmony[i % 4 / 2]), at)
        mix(i % 4 ? snare : kick, at, play ? 1 : .45)
      } else {
        for (let j = 0; j < 3; j++) mix(instrument('string', harmony[2 + j]), at + j * .046)
      }
      if (play) mix(hat, at, i % 2 ? .72 : .32)
      const key = melody[index][i]
      if (key && !(bar >= 16 && bar < 20)) {
        const voice = instrument('lead', key - (bar >= 20 && bar < 24 ? 12 : 0))
        mix(voice, at)
        mix(voice, at + 1.47, .14)
      }
      if (play && index % 8 === 7 && i >= 5) mix(snare, at, (i - 3) * .25)
    }
  }
  return music
}

export class Sound {
  constructor() {
    this.mode = 'off'
    this.muted = false
    this.buffers = new Map()
    this.lastEffect = new Map()
  }

  unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!Context) return
    if (!this.ctx) {
      try {
        this.ctx = new Context()
      } catch {
        return
      }
      this.master = this.ctx.createGain()
      this.master.gain.value = .72
      this.master.connect(this.ctx.destination)
      this.effectBus = this.ctx.createGain()
      this.effectBus.gain.value = this.fxLevel ?? 1
      this.effectBus.connect(this.master)
      document.addEventListener('visibilitychange', () => this.sync())
    }
    this.sync()
  }

  levels({music,effects}) {
    this.musicLevel = music/100
    this.fxLevel = effects/100
    if(this.volume) this.volume.gain.value = this.musicLevel
    if(this.effectBus) this.effectBus.gain.value = this.fxLevel
  }

  mute(isMuted) {
    this.muted = isMuted
    this.sync()
  }

  track(mode) {
    this.mode = mode
    this.sync()
  }

  sync() {
    const ctx = this.ctx
    if (!ctx) return
    if (this.muted || document.hidden) {
      ctx.suspend().catch(() => {})
      return
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    if (this.playing === this.mode) return
    if (this.song) {
      this.volume.gain.setTargetAtTime(0, ctx.currentTime, .018)
      this.song.stop(ctx.currentTime + .12)
      this.song = null
    }
    this.playing = this.mode
    if (this.mode !== 'off') this.startMusic(this.mode)
  }

  async startMusic(mode) {
    // Let the first tap and any scene transition finish before preparing a loop.
    if (!this.buffers.has(mode)) {
      await yieldToGame()
      if (this.playing !== mode) return
      this.cache(mode, await tune(mode))
    }
    if (this.playing !== mode || this.song) return
    this.volume = this.ctx.createGain()
    this.volume.gain.value = this.musicLevel ?? 1
    this.volume.connect(this.master)
    this.song = this.source(mode)
    this.song.loop = true
    this.song.connect(this.volume)
    this.song.start()
  }

  cache(name, data) {
    const buffer = this.ctx.createBuffer(1, data.length, RATE)
    buffer.getChannelData(0).set(data)
    this.buffers.set(name, buffer)
  }

  source(name) {
    const voice = this.ctx.createBufferSource()
    voice.buffer = this.buffers.get(name)
    return voice
  }

  play(name, pitch=1) {
    if (!this.ctx || this.muted || document.hidden || !Object.hasOwn(effects, name)) return
    // One blast may hit several targets in a single frame.
    const now = this.ctx.currentTime
    if (now - this.lastEffect.get(name) < .028) return
    this.lastEffect.set(name, now)
    if (!this.buffers.has(name)) {
      const data = sample(2.2)
      effects[name](data)
      let end = data.length
      while (end > 1 && Math.abs(data[end - 1]) < .0001) end--
      this.cache(name, data.subarray(0, end))
    }
    const voice = this.source(name)
    if(name.startsWith('shot'))voice.playbackRate.value=pitch*(.978+Math.random()*.044)
    if (['fire', 'blast', 'honey', 'storm', 'frost', 'hit', 'pop', 'toss', 'reflect'].includes(name)) {
      voice.playbackRate.value = .945 + Math.random() * .11
    }
    voice.connect(this.effectBus)
    voice.start()
  }
}

// Per-weapon voices use the same offline mixer and volume controls as the game.
const voices=[
 out=>{effects.fire(out);glide(out,.065,.11,.13,430,1160)}, // milk splash
 out=>{effects.blast(out);for(let i=0;i<4;i++)glide(out,i*.018,.09,.16,540+i*110,140)},
 out=>{effects.honey(out);glide(out,.06,.16,.11,184,205)},
 out=>{effects.storm(out);rustle(out,.19,.08,.14,.8)},
 out=>{effects.frost(out);glide(out,.1,.29,.09,2050,1720)},
 out=>{ // sniper crack and two distant reflections
  impact(out,520,54,.46,.88)
  for(const t of [.14,.29])rustle(out,t,.37,t===.14?.23:.11,.18)
  glide(out,.38,.09,.18,800,154)
 },
 out=>{impact(out,385,121,.085,.74);glide(out,.014,.06,.11,912,644)},
 out=>{impact(out,210,41,.41,.45);rustle(out,.025,.24,.44,.78);glide(out,.23,.1,.2,321,88)},
 out=>{impact(out,446,80,.26,.6);glide(out,.061,.17,.12,890,640);rustle(out,.15,.04,.2,.82)},
 out=>{impact(out,530,142,.14,.78);rustle(out,.08,.042,.22,.66)},
 out=>{rustle(out,0,.29,.6,.12);glide(out,.02,.19,.23,110,590,.1);glide(out,.13,.12,.27,256,74)},
 out=>{effects.kickback(out);rustle(out,.044,.37,.32,.07)},
 out=>{impact(out,261,98,.085,.47);glide(out,.028,.051,.24,394,810)},
 out=>{impact(out,190,39,.49,.29);ring(out,241,.41);rustle(out,.23,.11,.26,.72)},
 out=>{impact(out,310,89,.18,.32);for(let i=0;i<5;i++)rustle(out,i*.021,.047,.25,.9)},
 out=>{glide(out,0,.105,.31,615,146,.013);rustle(out,.003,.046,.11,.13)},
 out=>{impact(out,394,67,.34,.55);ring(out,609,.46)},
 out=>{glide(out,0,.089,.34,990,150,.014);rustle(out,.002,.052,.22,.66);glide(out,.04,.048,.1,226,750)},
 out=>{impact(out,388,96,.25,.81);glide(out,.034,.16,.15,632,1320,.07);glide(out,.12,.18,.1,1190,490)},
 out=>{impact(out,384,113,.13,.44);glide(out,.018,.12,.22,680,301)},
 out=>{glide(out,0,.18,.52,133,780,.04);rustle(out,.034,.34,.28,.87);glide(out,.08,.12,.22,220,860)},
 out=>{impact(out,345,77,.19,.63);for(let i=0;i<6;i++)rustle(out,.05+i*.018,.027,.23,.92)},
 out=>{rustle(out,0,.067,.33,.83);glide(out,0,.21,.31,1640,224,.027);ring(out,941,.16)}
]
function impact(out,high,low,duration,cutoff){
 glide(out,0,duration,.46,high,low,.016)
 rustle(out,0,duration*.6,.42,cutoff)
}
function ring(out,f,duration){
 for(const [ratio,amp] of [[1,.22],[1.52,.11],[2.41,.068]])glide(out,.016,duration,amp,f*ratio)
}
effects.charge=out=>{
 glide(out,0,.54,.37,80,420,.21)
 rustle(out,0,.65,.35,.09)
 for(const t of [0,.1,.18,.25])glide(out,t,.14,.32,185,49)
}
export function shotSample(slot){
 const out=sample(.85)
 voices[slot](out)
 for(let i=0;i<out.length;i++)out[i]=.87*Math.tanh(out[i])
 return out
}
for(const slot of voices.keys())effects['shot'+slot]=out=>out.set(shotSample(slot))
