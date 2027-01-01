import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { session, space, startBackend } from "@/test/backend"
import { openApp } from "@/test/render"
import { controlledReply, message, server, url } from "@/test/server"

const PATH = "/spaces/space1/sessions/s1"
const scene = { spaces: [space()], sessions: [session()] }
const past = [
  message({ position: 1, content: "What is a cell?" }),
  message({
    position: 2,
    role: "assistant",
    content: "The smallest living unit.",
    sources: [{ document_id: "d1", filename: "cells.pdf", location: "page 4" }],
  }),
]
const box = () => screen.findByLabelText("Your message")
const log = () => screen.getByRole("log")

describe("history", () => {
  it("continues a session with its sources", async () => {
    startBackend({ ...scene, messages: past })
    openApp(PATH)
    expect(await screen.findByText("The smallest living unit.")).toBeVisible()
    expect(screen.getByText("cells.pdf, page 4")).toBeVisible()
    expect(screen.getByRole("heading", { name: "Cells" })).toBeVisible()
  })

  it("loads older messages when asked", async () => {
    const many = Array.from({ length: 60 }, (_, n) =>
      message({ position: n + 1, content: `m${n}.` })
    )
    startBackend({ ...scene, messages: many })
    const { user } = openApp(PATH)
    expect(await screen.findByText("m59.")).toBeVisible()
    expect(screen.queryByText("m9.")).not.toBeInTheDocument()
    await user.click(
      screen.getByRole("button", { name: "Show older messages" })
    )
    expect(await screen.findByText("m0.")).toBeVisible()
    expect(
      screen.queryByRole("button", { name: "Show older messages" })
    ).not.toBeInTheDocument()
    const texts = within(log())
      .getAllByText(/^m\d+\.$/)
      .map((item) => item.textContent)
    expect(texts).toEqual(many.map((item) => item.content))
  })

  it("shows only what was heard of a stopped reply", async () => {
    const reply = {
      role: "assistant",
      content: "Hot 🌋 lava flows",
      position: 2,
    } as const
    startBackend({
      ...scene,
      messages: [past[0], message({ ...reply, heard_chars: 5 })],
    })
    openApp(PATH)
    expect(await screen.findByText("Hot 🌋")).toBeVisible()
    expect(screen.getByText("Stopped")).toBeVisible()
  })

  it("explains a session that does not exist", async () => {
    startBackend({ spaces: [space()] })
    openApp(PATH)
    expect(await screen.findByText("It does not exist.")).toBeVisible()
  })
})

describe("conversation", () => {
  it("lets the tutor open a new session, once", async () => {
    startBackend(scene)
    const reply = controlledReply("s1")
    server.use(reply.handler)
    openApp(PATH)
    await waitFor(() => expect(reply.requests).toHaveLength(1))
    expect(reply.requests[0]).not.toHaveProperty("content")
    reply.send({ type: "token", text: "Hello! Your files cover cells." })
    expect(
      await screen.findByText("Hello! Your files cover cells.")
    ).toBeVisible()
  })

  it("sends with Enter and shows the reply as it arrives", async () => {
    const data = startBackend({ ...scene, messages: [...past] })
    const reply = controlledReply("s1")
    server.use(reply.handler)
    const { user } = openApp(PATH)
    await user.type(await box(), "And a virus?{Enter}")
    expect(await within(log()).findByText("And a virus?")).toBeVisible()
    expect(await box()).toHaveValue("")
    expect(screen.getByText("Thinking")).toBeVisible()
    await waitFor(() => expect(reply.requests).toHaveLength(1))
    reply.send({ type: "token", text: "Not a " })
    reply.send({ type: "token", text: "cell." })
    expect(await screen.findByText("Not a cell.")).toBeVisible()

    data.messages.push(
      message({ position: 3, content: "And a virus?" }),
      message({ position: 4, role: "assistant", content: "Not a cell." })
    )
    reply.finish()
    expect(await screen.findByRole("button", { name: "Send" })).toBeVisible()
    expect(screen.getAllByText("Not a cell.")).toHaveLength(1)
    expect(screen.getAllByText("And a virus?")).toHaveLength(1)
  })

  it("starts a new line with Shift and Enter, and never sends blank text", async () => {
    startBackend({ ...scene, messages: past })
    const { user } = openApp(PATH)
    const input = await box()
    await user.type(input, "one{Shift>}{Enter}{/Shift}two")
    expect(input).toHaveValue("one\ntwo")
    await user.clear(input)
    await user.type(input, "   {Enter}")
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled()
  })

  it("does not send while a word is being composed, as in Hindi or Japanese", async () => {
    startBackend({ ...scene, messages: past })
    const { user } = openApp(PATH)
    const input = await box()
    await user.type(input, "にほん")
    fireEvent.keyDown(input, { key: "Enter", isComposing: true })
    expect(input).toHaveValue("にほん")
  })

  it("stops the tutor", async () => {
    const data = startBackend({ ...scene, messages: [...past] })
    const reply = controlledReply("s1")
    const heard: unknown[] = []
    server.use(
      reply.handler,
      http.patch(url("/sessions/s1/messages/r1"), async ({ request }) => {
        heard.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      })
    )
    const { user } = openApp(PATH)
    await user.type(await box(), "Explain{Enter}")
    await waitFor(() => expect(reply.requests).toHaveLength(1))
    reply.send({ type: "started", message_id: "r1" })
    reply.send({ type: "token", text: "It is" })
    await screen.findByText("It is")
    const { id } = reply.requests[0] as { id: string }
    data.messages.push(
      message({ id, position: 3, content: "Explain" }),
      message({
        position: 4,
        role: "assistant",
        content: "It is",
        status: "interrupted",
      })
    )
    await user.click(screen.getByRole("button", { name: "Stop" }))
    expect(await screen.findByText("Stopped")).toBeVisible()
    expect(heard).toEqual([{ heard_chars: 5 }])
  })

  it("interrupts the tutor when the user writes something new", async () => {
    startBackend({ ...scene, messages: past })
    const first = controlledReply("s1")
    server.use(first.handler)
    const { user } = openApp(PATH)
    await user.type(await box(), "One{Enter}")
    await waitFor(() => expect(first.requests).toHaveLength(1))
    const second = controlledReply("s1")
    server.use(second.handler)
    await user.type(await box(), "Two{Enter}")
    await waitFor(() => expect(second.requests).toHaveLength(1))
    expect(second.requests[0]).toMatchObject({ content: "Two" })
  })

  it("tries a failed reply again with the same message", async () => {
    const failed = message({
      position: 2,
      role: "assistant",
      content: "",
      status: "failed",
    })
    startBackend({ ...scene, messages: [past[0], failed] })
    const reply = controlledReply("s1")
    server.use(reply.handler)
    const { user } = openApp(PATH)
    await user.click(await screen.findByRole("button", { name: "Try again" }))
    await waitFor(() => expect(reply.requests).toHaveLength(1))
    expect(reply.requests[0]).toEqual({
      id: past[0].id,
      content: past[0].content,
    })
    expect(screen.getAllByText("What is a cell?")).toHaveLength(1)
  })

  it("offers to try again after a lost connection", async () => {
    startBackend({ ...scene, messages: past })
    server.use(
      http.post(url("/sessions/s1/messages"), () => HttpResponse.error())
    )
    const { user } = openApp(PATH)
    await user.type(await box(), "Hello{Enter}")
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not reach/i
    )
    const reply = controlledReply("s1")
    server.use(reply.handler)
    await user.click(screen.getByRole("button", { name: "Try again" }))
    await waitFor(() =>
      expect(reply.requests[0]).toMatchObject({ content: "Hello" })
    )
  })

  it("keeps a draft while the user looks at another page", async () => {
    startBackend({ ...scene, messages: past })
    const { user } = openApp(PATH)
    await user.type(await box(), "Half a thou")
    await user.click(screen.getAllByRole("link", { name: "Biology" })[0])
    await screen.findByRole("region", { name: "Files" })
    await user.click(screen.getAllByRole("link", { name: /Cells/ })[0])
    expect(await box()).toHaveValue("Half a thou")
  })
})

it("lets the user choose among the models that are available", async () => {
  startBackend({ ...scene, messages: past })
  const reply = controlledReply("s1")
  server.use(reply.handler)
  const { user } = openApp(PATH)
  await user.click(await screen.findByRole("combobox", { name: "Model" }))
  expect(screen.queryByText("Google")).not.toBeInTheDocument()
  await user.click(await screen.findByRole("option", { name: "qwen" }))
  await user.type(await box(), "Hi{Enter}")
  await waitFor(() =>
    expect(reply.requests[0]).toMatchObject({ model: "ollama:qwen" })
  )
})

it("deletes a session and returns to its space", async () => {
  const data = startBackend({ ...scene, messages: past })
  const { user, router } = openApp(PATH)
  await user.click(
    await within(await screen.findByRole("main")).findByRole("button", {
      name: "Options for Cells",
    })
  )
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    })
  )
  await waitFor(() =>
    expect(router.state.location.pathname).toBe("/spaces/space1")
  )
  expect(data.sessions).toHaveLength(0)
})

it("renames a session", async () => {
  startBackend({ ...scene, messages: past })
  const { user } = openApp(PATH)
  await user.click(
    await within(await screen.findByRole("main")).findByRole("button", {
      name: "Options for Cells",
    })
  )
  await user.click(await screen.findByRole("menuitem", { name: "Rename" }))
  const name = await screen.findByLabelText("Name")
  await user.clear(name)
  await user.type(name, "Exam practice{Enter}")
  expect(
    await screen.findByRole("heading", { name: "Exam practice" })
  ).toBeVisible()
  expect(
    await screen.findByRole("link", { name: "Exam practice" })
  ).toBeVisible()
})
