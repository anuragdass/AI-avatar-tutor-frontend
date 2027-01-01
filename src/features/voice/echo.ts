const MOSTLY = 0.6

const words = (text: string) =>
  text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []

/** Whether the microphone heard the tutor's own voice from the loudspeakers, not the user. */
export function isEcho(heard: string, spoken: string): boolean {
  const said = new Set(words(spoken))
  const all = words(heard)
  const known = all.filter((word) => said.has(word))
  return all.length > 0 && known.length / all.length >= MOSTLY
}
