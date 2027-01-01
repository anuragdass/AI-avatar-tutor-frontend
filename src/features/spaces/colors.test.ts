import { expect, it } from "vitest"
import { getHues } from "./colors"

const spaces = Array.from({ length: 12 }, (_, n) => ({
  id: `space-${n}`,
  created_at: `2026-12-${String(n + 10)}T00:00:00Z`,
}))

it("gives the first nine spaces different colours", () => {
  const hues = getHues(spaces.slice(0, 9))
  expect(new Set(hues.values()).size).toBe(9)
  expect(getHues(spaces).size).toBe(12)
})

it("keeps a colour when the order changes or a space is added", () => {
  const before = getHues(spaces.slice(0, 5))
  const after = getHues(spaces.slice(0, 7).toReversed())
  for (const [id, hue] of before) expect(after.get(id)).toBe(hue)
})
