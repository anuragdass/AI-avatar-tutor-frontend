import { screen, waitFor, within } from "@testing-library/react"
import { http } from "msw"
import { describe, expect, it } from "vitest"
import { document, session, space, startBackend } from "@/test/backend"
import { openApp } from "@/test/render"
import { failure, server, url } from "@/test/server"

it("guides a new user to create a first space", async () => {
  startBackend()
  const { user, router } = openApp("/")
  await user.click(
    await screen.findByRole("button", { name: "Create a space" })
  )
  await user.type(await screen.findByLabelText("Name"), "Chemistry{Enter}")
  expect(
    await screen.findByRole("heading", { name: "Chemistry" })
  ).toBeVisible()
  expect(router.state.location.pathname).toBe("/spaces/space1")
  expect(await screen.findByRole("link", { name: "Chemistry" })).toBeVisible()
})

it("keeps the dialog open when creating fails", async () => {
  startBackend()
  server.use(
    http.post(url("/spaces"), () =>
      failure(500, "internal_error", "Something broke.")
    )
  )
  const { user } = openApp("/")
  await user.click(
    await screen.findByRole("button", { name: "Create a space" })
  )
  await user.type(await screen.findByLabelText("Name"), "Chemistry{Enter}")
  expect(await screen.findByRole("alert")).toHaveTextContent("Something broke.")
  expect(screen.getByLabelText("Name")).toHaveValue("Chemistry")
})

it("does not accept a blank name", async () => {
  startBackend()
  const { user } = openApp("/")
  await user.click(
    await screen.findByRole("button", { name: "Create a space" })
  )
  await user.type(await screen.findByLabelText("Name"), "   {Enter}")
  expect(await screen.findByText(/enter a name/i)).toBeVisible()
})

it("renames a space everywhere", async () => {
  startBackend({ spaces: [space()] })
  const { user } = openApp("/spaces/space1")
  await user.click(
    await within(await screen.findByRole("main")).findByRole("button", {
      name: "Options for Biology",
    })
  )
  await user.click(await screen.findByRole("menuitem", { name: "Rename" }))
  const name = await screen.findByLabelText("Name")
  expect(name).toHaveValue("Biology")
  await user.clear(name)
  await user.type(name, "Genetics{Enter}")
  expect(await screen.findByRole("heading", { name: "Genetics" })).toBeVisible()
  expect(await screen.findByRole("link", { name: "Genetics" })).toBeVisible()
})

it("deletes a space only after confirming, and leaves its page", async () => {
  const data = startBackend({ spaces: [space()] })
  const { user, router } = openApp("/spaces/space1")
  await user.click(
    await within(await screen.findByRole("main")).findByRole("button", {
      name: "Options for Biology",
    })
  )
  await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
  const dialog = await screen.findByRole("alertdialog")
  expect(dialog).toHaveTextContent(/files and sessions/i)
  expect(data.spaces).toHaveLength(1)
  await user.click(within(dialog).getByRole("button", { name: "Delete" }))
  await waitFor(() => expect(router.state.location.pathname).toBe("/"))
  expect(data.spaces).toHaveLength(0)
})

it("explains a space that does not exist", async () => {
  startBackend()
  openApp("/spaces/nope")
  expect(await screen.findByText("It does not exist.")).toBeVisible()
})

it("explains an address that does not exist", async () => {
  startBackend()
  openApp("/nowhere")
  expect(await screen.findByText(/page does not exist/i)).toBeVisible()
})

it("lists the sessions and starts a new one", async () => {
  startBackend({
    spaces: [space()],
    sessions: [session(), session({ id: "s0", title: null })],
  })
  const { user, router } = openApp("/spaces/space1")
  const list = await screen.findByRole("region", { name: "Sessions" })
  expect(await within(list).findByRole("link", { name: /Cells/ })).toBeVisible()
  expect(within(list).getByRole("link", { name: /New session/ })).toBeVisible() // has no title yet
  server.use(
    http.post(url("/sessions/:id/messages"), () => failure(500, "x", "x"))
  )
  await user.click(screen.getByRole("button", { name: "New session" }))
  await waitFor(() =>
    expect(router.state.location.pathname).toBe("/spaces/space1/sessions/s3")
  )
})

it("shows what the space contains", async () => {
  startBackend({ spaces: [space()], documents: [document()] })
  openApp("/spaces/space1")
  const files = await screen.findByRole("region", { name: "Files" })
  expect(await within(files).findByText("cells.pdf")).toBeVisible()
})

const sidebar = async () =>
  within(await screen.findByRole("navigation", { name: "Spaces" }))

describe("the list on the side", () => {
  const spaces = [space(), space({ id: "space2", name: "Chemistry" })]

  it("renames and deletes a space without leaving the open one", async () => {
    const data = startBackend({ spaces: [...spaces] })
    const { user, router } = openApp("/spaces/space1")
    const side = await sidebar()
    await user.click(
      await side.findByRole("button", { name: "Options for Chemistry" })
    )
    await user.click(await screen.findByRole("menuitem", { name: "Rename" }))
    const name = await screen.findByLabelText("Name")
    await user.clear(name)
    await user.type(name, "Physics{Enter}")
    await user.click(
      await side.findByRole("button", { name: "Options for Physics" })
    )
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Delete" }))
    await waitFor(() => expect(data.spaces).toHaveLength(1))
    await waitFor(() => expect(side.queryByText("Physics")).toBeNull())
    expect(router.state.location.pathname).toBe("/spaces/space1")
  })

  it("deletes the open session, and then shows its space", async () => {
    const data = startBackend({
      spaces: [space()],
      sessions: [session(), session({ id: "s2", title: "Genes" })],
    })
    server.use(
      http.post(url("/sessions/:id/messages"), () => failure(500, "x", "x"))
    )
    const { user, router } = openApp("/spaces/space1/sessions/s1")
    const side = await sidebar()
    for (const [name, path] of [
      ["Genes", "/spaces/space1/sessions/s1"],
      ["Cells", "/spaces/space1"],
    ]) {
      await user.click(
        await side.findByRole("button", { name: `Options for ${name}` })
      )
      await user.click(await screen.findByRole("menuitem", { name: "Delete" }))
      const dialog = await screen.findByRole("alertdialog")
      await user.click(within(dialog).getByRole("button", { name: "Delete" }))
      await waitFor(() => expect(side.queryByText(name)).toBeNull())
      expect(router.state.location.pathname).toBe(path)
    }
    expect(data.sessions).toHaveLength(0)
  })

  it("starts a session in the open space", async () => {
    startBackend({ spaces })
    server.use(
      http.post(url("/sessions/:id/messages"), () => failure(500, "x", "x"))
    )
    const { user, router } = openApp("/spaces/space1")
    const side = await sidebar()
    await user.click(
      await side.findByRole("button", { name: "New session in Biology" })
    )
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/spaces/space1/sessions/s1")
    )
  })

  it("shows the newest sessions, and always the open one", async () => {
    const sessions = Array.from({ length: 9 }, (_, n) =>
      session({ id: `s${n}`, title: `Talk ${n}` })
    )
    startBackend({ spaces: [space()], sessions })
    server.use(
      http.post(url("/sessions/:id/messages"), () => failure(500, "x", "x"))
    )
    const { user } = openApp("/spaces/space1/sessions/s8")
    const side = await sidebar()
    expect(await side.findByRole("link", { name: "Talk 8" })).toBeVisible()
    expect(side.getAllByRole("link", { name: /Talk/ })).toHaveLength(7)
    await user.click(side.getByRole("button", { name: "Show all 9" }))
    expect(side.getAllByRole("link", { name: /Talk/ })).toHaveLength(9)
    await user.click(side.getByRole("button", { name: "Show fewer" }))
    expect(side.queryByRole("link", { name: "Talk 7" })).toBeNull()
  })

  it("finds a space by name once there are many", async () => {
    const many = Array.from({ length: 7 }, (_, n) =>
      space({ id: `space${n}`, name: `Topic ${n}` })
    )
    startBackend({ spaces: many })
    const { user } = openApp("/")
    const side = await sidebar()
    const box = await side.findByLabelText("Find a space")
    await user.type(box, " topic 3")
    expect(side.getAllByRole("link")).toHaveLength(1)
    await user.type(box, "x")
    expect(side.getByText("No space has this name.")).toBeVisible()
    await user.clear(box)
    expect(side.getAllByRole("link")).toHaveLength(7)
  })
})
