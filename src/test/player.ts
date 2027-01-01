import type { Clip, Player } from "@/features/voice/player"

type FakeClip = Clip & { text: string }

/** Stands in for the loudspeakers. The recordings of tests are their own text. */
export function fakePlayer() {
  const started: { text: string; from: number }[] = []
  let current: { clip: FakeClip; onEnd: () => void } | null = null
  let position = 0
  let clock = 100
  const player: Player = {
    prepare: (recording) => {
      const text = new TextDecoder().decode(recording)
      const clip: FakeClip = { text, duration: 10 }
      return Promise.resolve(clip)
    },
    play: (clip, from, onEnd) => {
      current = { clip: clip as FakeClip, onEnd }
      position = from
      started.push({ text: current.clip.text, from })
    },
    stop: () => {
      current = null
    },
    position: () => position,
    now: () => clock,
    level: () => 0.5,
    close: () => {
      current = null
    },
  }
  return {
    player,
    started,
    texts: () => started.map(({ text }) => text),
    isPlaying: () => current !== null,
    /** Play until just before this word. */
    reach: (word: string) => {
      const { text } = current!.clip
      const next = ((text.indexOf(word) + 0.5) / text.length) * 10
      clock += next - position
      position = next
    },
    finish: () => {
      const { onEnd } = current!
      clock += 10 - position
      position = 10
      current = null
      onEnd()
    },
    wait: (seconds: number) => {
      clock += seconds
    },
  }
}
