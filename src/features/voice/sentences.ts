const MAX_CHARS = 300
const EARLY_CHARS = 40
const segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" })

/**
 * Where the next piece to read aloud ends, or null while it may still grow. `isFirst` also accepts
 * half a long sentence, so that the tutor starts to speak sooner.
 */
export function findEnd(
  text: string,
  isComplete: boolean,
  isFirst: boolean
): number | null {
  const [sentence, another] = segmenter.segment(text)
  if (!sentence) return null
  const isWhole = !!another || isComplete
  const { length } = sentence.segment
  if (isWhole && length <= MAX_CHARS) return length
  if (isFirst) {
    const comma = /[,;:،] /g
    comma.lastIndex = EARLY_CHARS
    const found = comma.exec(sentence.segment)
    if (found && found.index < MAX_CHARS) return found.index + 2
  }
  if (length <= MAX_CHARS) return null
  const space = sentence.segment.lastIndexOf(" ", MAX_CHARS)
  return space > 0 ? space + 1 : MAX_CHARS
}

/** The start of the word at this position. */
export function findWordStart(text: string, position: number): number {
  if (position >= text.length) return text.length
  return text.lastIndexOf(" ", position - 1) + 1
}
