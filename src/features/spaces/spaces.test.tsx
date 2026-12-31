import { screen, waitFor, within } from "@testing-library/react"
import { http } from "msw"
import { expect, it } from "vitest"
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
    await screen.findByRole("button", { name: "Options for Biology" })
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
    await screen.findByRole("button", { name: "Options for Biology" })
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
  await user.click(within(list).getByRole("button", { name: "New session" }))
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
