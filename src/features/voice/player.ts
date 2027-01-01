/** A piece of speech that is ready to play. */
export type Clip = { readonly duration: number }

/** Plays one clip at a time. Times are in seconds. */
export type Player = {
  prepare: (recording: ArrayBuffer) => Promise<Clip>
  play: (clip: Clip, from: number, onEnd: () => void) => void
  /** Stop, without calling `onEnd`. */
  stop: () => void
  /** How far the clip has played. */
  position: () => number
  /** Only the difference between two times means something. */
  now: () => number
  /** How loud it is now, from 0 to 1. */
  level: () => number
  close: () => void
}

/**
 * Plays through the page, not through `speechSynthesis`: the browser only removes sound from the
 * microphone that it has played itself.
 */
export function openPlayer(): Player {
  const context = new AudioContext()
  const meter = context.createAnalyser()
  meter.fftSize = 512
  meter.connect(context.destination)
  const wave = new Float32Array(meter.fftSize)
  let source: AudioBufferSourceNode | null = null
  let startedAt = 0

  function stop() {
    if (!source) return
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
  }

  return {
    prepare: (recording) => context.decodeAudioData(recording),
    play: (clip, from, onEnd) => {
      stop()
      void context.resume() // browsers may pause it, for example after a phone call
      source = new AudioBufferSourceNode(context, {
        buffer: clip as AudioBuffer,
      })
      source.connect(meter)
      source.onended = () => {
        source = null
        onEnd()
      }
      startedAt = context.currentTime - from
      source.start(0, from)
    },
    stop,
    position: () => Math.max(0, context.currentTime - startedAt),
    now: () => context.currentTime,
    level: () => {
      meter.getFloatTimeDomainData(wave)
      return getLevel(wave)
    },
    close: () => {
      stop()
      void context.close()
    },
  }
}

/** Loudness from 0 to 1, where normal speech is somewhere in the middle. */
export function getLevel(wave: Float32Array): number {
  const power = wave.reduce((sum, value) => sum + value * value, 0)
  return Math.min(1, Math.sqrt(power / wave.length) * 6)
}
