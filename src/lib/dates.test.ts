import { expect, it } from "vitest"
import { formatWhen } from "./dates"

const now = Date.parse("2026-12-31T12:00:00Z")

it.each([
  ["2026-12-31T12:00:30Z", "just now"], // the clocks of two computers differ
  ["2026-12-31T11:59:30Z", "just now"],
  ["2026-12-31T11:55:00Z", "5 minutes ago"],
  ["2026-12-31T09:00:00Z", "3 hours ago"],
  ["2026-12-30T11:00:00Z", "yesterday"],
  ["2026-12-03T12:00:00Z", "Dec 3, 2026"],
])("shows %s as %s", (iso, expected) => {
  expect(formatWhen(iso, now)).toBe(expected)
})
