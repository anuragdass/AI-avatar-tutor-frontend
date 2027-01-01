/** Speech recognition mishears about this share of an echo, which is quiet and distorted. */
const MAX_DIFFERENCE = 0.35
const SHORT = 3

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim()

/**
 * Whether the microphone heard the tutor and not the user: what was heard is, with a few mistakes,
 * a part of what was spoken. Single words in common are not enough, because a question often
 * repeats them.
 */
export function isEcho(heard: string, spoken: string): boolean {
  const part = normalize(heard)
  const whole = normalize(spoken)
  if (!part || !whole) return false
  if (part.length <= SHORT) return ` ${whole} `.includes(` ${part} `)
  return getDistance(part, whole) / part.length <= MAX_DIFFERENCE
}

/** The fewest letters to change, add or remove to turn `part` into some part of `whole`. */
function getDistance(part: string, whole: string): number {
  // It may begin anywhere in `whole` for free, so the first row is all zeros.
  let row = new Array<number>(whole.length + 1).fill(0)
  for (let i = 1; i <= part.length; i += 1) {
    const next = [i]
    for (let j = 1; j <= whole.length; j += 1) {
      const change = row[j - 1] + (part[i - 1] === whole[j - 1] ? 0 : 1)
      next.push(Math.min(change, row[j] + 1, next[j - 1] + 1))
    }
    row = next
  }
  return Math.min(...row) // and it may end anywhere
}
