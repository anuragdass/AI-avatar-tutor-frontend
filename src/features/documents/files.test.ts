import { expect, it } from "vitest"
import { formatSize, getFileProblem } from "./files"

it.each([
  [0, "1 kB"],
  [175, "1 kB"],
  [2048, "2 kB"],
  [1_500_000, "1.5 MB"],
  [500_000_000, "500 MB"],
  [2_000_000_000, "2 GB"],
])("shows %i bytes as %s", (bytes, text) => {
  expect(formatSize(bytes, "en")).toBe(text)
})

it("looks only at the last part of a file name, in any case", () => {
  expect(getFileProblem(new File(["x"], "My.Notes.PDF"))).toBeNull()
  expect(getFileProblem(new File(["x"], "notes.pdf.exe"))).toMatch(
    /not supported/
  )
  expect(getFileProblem(new File(["x"], "pdf"))).toMatch(/not supported/)
})
