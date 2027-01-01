import type { SpaceRead } from "@/api"

const HUES = [10, 50, 95, 140, 175, 215, 255, 290, 330]
/** To a clearly different colour, and through all of them before one repeats. */
const STEP = 4

function hash(id: string): number {
  let sum = 0
  for (const letter of id) sum = (sum * 31 + letter.charCodeAt(0)) % 9973
  return sum
}

/**
 * A colour for each space, so that it is found without reading. It comes from the ID and stays the
 * same. Only when an older space has it already, the newer one takes the next free colour.
 */
export function getHues(
  spaces: Pick<SpaceRead, "id" | "created_at">[]
): Map<string, number> {
  const hues = new Map<string, number>()
  const oldestFirst = spaces.toSorted(
    (a, b) =>
      a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)
  )
  let used = new Set<number>()
  for (const { id } of oldestFirst) {
    if (used.size === HUES.length) used = new Set()
    let index = hash(id) % HUES.length
    while (used.has(index)) index = (index + STEP) % HUES.length
    used.add(index)
    hues.set(id, HUES[index])
  }
  return hues
}
