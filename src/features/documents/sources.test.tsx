import { screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import type { SourceRead } from "@/api"
import { document, session, space, startBackend } from "@/test/backend"
import { openApp } from "@/test/render"
import { message } from "@/test/server"
import { getLink, getSeconds, tidyPassage } from "./sources"

const source = {
  document_id: "d1",
  filename: "cells.pdf",
  location: "page 4",
  passages: [3, 5],
}

async function openSource(
  values: Partial<SourceRead> = {},
  initial: Parameters<typeof startBackend>[0] = {}
) {
  const cited = { ...source, ...values }
  startBackend({
    spaces: [space()],
    sessions: [session()],
    documents: [document({ id: "d1" })],
    messages: [
      message({ position: 1, content: "What is a cell?" }),
      message({
        position: 2,
        role: "assistant",
        content: "A unit.",
        sources: [cited],
      }),
    ],
    passages: [
      { position: 3, location: "page 4", text: "A cell is\nsmall." },
      { position: 4, location: "page 4", text: "Not used" },
      { position: 5, location: "page 4", text: "Cells divide." },
    ],
    ...initial,
  })
  const { user } = openApp("/spaces/space1/sessions/s1")
  const list = await screen.findByRole("list", { name: "Sources" })
  await user.click(within(list).getByRole("button"))
  const dialog = await screen.findByRole("dialog", { name: cited.filename })
  return { user, dialog: within(dialog) }
}

describe("a source", () => {
  it("opens the passages that were used, and the file at that page", async () => {
    const { user, dialog } = await openSource()
    expect(await dialog.findByText("A cell is small.")).toBeVisible()
    expect(dialog.getByText("Cells divide.")).toBeVisible()
    expect(dialog.queryByText("Not used")).toBeNull()
    const link = await dialog.findByRole("link", { name: "Open page 4" })
    expect(link).toHaveAttribute(
      "href",
      expect.stringMatching(/\/api\/v1\/documents\/d1\/file#page=4$/)
    )
    expect(link).toHaveAttribute("target", "_blank")
    await user.keyboard("{Escape}")
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("plays a recording from that moment", async () => {
    const { dialog } = await openSource(
      { filename: "talk.mp3", location: "1:02:03" },
      { documents: [document({ id: "d1", kind: "audio" })] }
    )
    expect(await dialog.findByLabelText("talk.mp3")).toHaveAttribute(
      "src",
      expect.stringMatching(/\/file#t=3723$/)
    )
    expect(dialog.getByText("What the tutor used, at 1:02:03")).toBeVisible()
  })

  it("still opens the file when an old answer has no passages", async () => {
    const { dialog } = await openSource({ passages: undefined })
    expect(dialog.getByText(/were not saved/)).toBeVisible()
    expect(
      await dialog.findByRole("link", { name: "Open page 4" })
    ).toBeVisible()
  })

  it("says when the file was deleted", async () => {
    const { dialog } = await openSource({}, { documents: [] })
    expect(await dialog.findByRole("alert")).toHaveTextContent(/was deleted/)
    expect(dialog.queryByRole("link")).toBeNull()
  })
})

it("reads times, and nothing else, as times", () => {
  expect(getSeconds("0:07")).toBe(7)
  expect(getSeconds("12:30")).toBe(750)
  expect(getSeconds("1:00:00")).toBe(3600)
  expect(getSeconds("page 4")).toBeNull()
})

it("links to what the browser can show", () => {
  const label = (filename: string, location: string | null) =>
    getLink({ filename, location })
  expect(label("a.pdf", "page 12")).toMatchObject({ hash: "#page=12" })
  expect(label("a.txt", null)).toMatchObject({
    label: "Open the file",
    hash: "",
  })
  expect(label("a.PPTX", "slide 2")).toMatchObject({
    label: "Download the file",
    isDownload: true,
  })
})

it("joins the lines of a printed page, but not its paragraphs", () => {
  expect(tidyPassage("one \ntwo\n\nthree", "page 1")).toBe("one two\n\nthree")
  expect(tidyPassage("a\nb", "slide 1")).toBe("a\nb")
})
