import { describe, expect, it } from "vitest"
import { isEcho } from "./echo"
import { findEnd, findWordStart } from "./sentences"

describe("findEnd", () => {
  const first = (text: string, isComplete = false, isFirst = false) => {
    const end = findEnd(text, isComplete, isFirst)
    return end === null ? null : text.slice(0, end)
  }
  it("waits for the end of a sentence", () => {
    expect(first("Lava is hot.")).toBeNull() // it may become "hot.5"
    expect(first("Lava is hot. It")).toBe("Lava is hot. ")
    expect(first("Lava is hot", true)).toBe("Lava is hot")
    expect(first("")).toBeNull()
  })
  it("does not split numbers, and knows the end of Hindi sentences", () => {
    expect(first("It is 3.5 km. Ok")).toBe("It is 3.5 km. ")
    expect(first("यह गरम है। और")).toBe("यह गरम है। ")
  })
  it("starts with half a sentence when it is long", () => {
    const long =
      "Lava is usually between 700 and 1200 degrees, which is hot enough to"
    expect(first(long)).toBeNull()
    expect(first(long, false, true)).toBe(
      "Lava is usually between 700 and 1200 degrees, "
    )
    expect(first("Well, lava is", false, true)).toBeNull() // too short to sound right
  })
  it("splits endless sentences between words", () => {
    const end = findEnd("lava ".repeat(100), true, false)!
    expect(end).toBeLessThanOrEqual(301)
    expect(end % 5).toBe(0)
    expect(findEnd("a".repeat(400), false, false)).toBe(300)
  })
})

it("findWordStart", () => {
  const starts = [0, 2, 4, 5, 6, 99].map((n) => findWordStart("Lava is", n))
  expect(starts).toEqual([0, 0, 0, 5, 5, 7])
})

describe("isEcho", () => {
  const spoken =
    "Lava is usually between 700 and 1200 degrees Celsius. Shall we go on?"
  it.each([
    ["between 700 and", true],
    ["is usually between seven", true],
    ["usally betwin 700 an", true], // misheard
    ["is", true],
    ["Wait, what is Celsius?", false],
    ["What is lava?", false], // uses the same words, but not in this order
    ["Stop", false],
    ["No", false],
    ["", false],
    ["...", false],
  ])("%s: %s", (heard, expected) => {
    expect(isEcho(heard, spoken)).toBe(expected)
  })
  it("knows words in Hindi", () => {
    expect(isEcho("बहुत गरम", "लावा बहुत गरम है।")).toBe(true)
    expect(isEcho("लावा क्या है?", "यह बहुत गरम है।")).toBe(false)
  })
  it("is never true without anything spoken", () => {
    expect(isEcho("Hello", "")).toBe(false)
  })
})
