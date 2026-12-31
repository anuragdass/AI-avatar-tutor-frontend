import { fireEvent, screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { expect, it } from "vitest"
import { document, space, startBackend } from "@/test/backend"
import { openApp } from "@/test/render"
import { failure, server, url } from "@/test/server"

const pdf = new File(["x"], "notes.pdf", { type: "application/pdf" })

it("uploads several files and follows them until they are ready", async () => {
  const data = startBackend({ spaces: [space()] })
  const { user } = openApp("/spaces/space1")
  const input = await screen.findByLabelText("Upload files")
  await user.upload(input, [pdf, new File(["y"], "talk.mp3")])
  expect(await screen.findByText("notes.pdf")).toBeVisible()
  expect(await screen.findByText("talk.mp3")).toBeVisible()
  expect(screen.getAllByText("Reading")).toHaveLength(2)

  for (const item of data.documents) item.status = "ready"
  await waitFor(() => expect(screen.getAllByText("Ready")).toHaveLength(2), {
    timeout: 4000,
  })
})

it("accepts files that are dropped", async () => {
  startBackend({ spaces: [space()] })
  openApp("/spaces/space1")
  const area = (await screen.findByLabelText("Upload files")).closest("label")!
  fireEvent.drop(area, { dataTransfer: { files: [pdf] } })
  expect(await screen.findByText("notes.pdf")).toBeVisible()
})

it("refuses files that the tutor cannot read, and still uploads the others", async () => {
  const data = startBackend({ spaces: [space()] })
  openApp("/spaces/space1")
  const area = (await screen.findByLabelText("Upload files")).closest("label")!
  fireEvent.drop(area, {
    dataTransfer: {
      files: [new File(["x"], "run.exe"), new File([], "empty.txt"), pdf],
    },
  })
  expect(await screen.findByText(/run\.exe.*not supported/i)).toBeVisible()
  expect(await screen.findByText(/empty\.txt.*empty/i)).toBeVisible()
  await waitFor(() =>
    expect(data.documents.map((item) => item.filename)).toEqual(["notes.pdf"])
  )
})

it("explains why an upload failed", async () => {
  startBackend({ spaces: [space()] })
  server.use(
    http.post(url("/spaces/:id/documents"), () =>
      failure(413, "storage_full", "Your storage is full.")
    )
  )
  const { user } = openApp("/spaces/space1")
  await user.upload(await screen.findByLabelText("Upload files"), pdf)
  expect(
    await screen.findByText(/notes\.pdf: Your storage is full/)
  ).toBeVisible()
})

it("explains a file that is too large, which the backend answers without JSON", async () => {
  startBackend({ spaces: [space()] })
  server.use(
    http.post(
      url("/spaces/:id/documents"),
      () => new HttpResponse("Too large", { status: 413 })
    )
  )
  const { user } = openApp("/spaces/space1")
  await user.upload(await screen.findByLabelText("Upload files"), pdf)
  expect(
    await screen.findByText(/notes\.pdf: The file is too large/)
  ).toBeVisible()
})

it("shows why a file could not be read", async () => {
  startBackend({
    spaces: [space()],
    documents: [
      document({ status: "failed", error: "No readable text was found." }),
    ],
  })
  openApp("/spaces/space1")
  expect(await screen.findByText("No readable text was found.")).toBeVisible()
})

it("deletes a file after confirming", async () => {
  const data = startBackend({ spaces: [space()], documents: [document()] })
  const { user } = openApp("/spaces/space1")
  await user.click(
    await screen.findByRole("button", { name: "Delete cells.pdf" })
  )
  await user.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", {
      name: "Delete",
    })
  )
  await waitFor(() =>
    expect(screen.queryByText("cells.pdf")).not.toBeInTheDocument()
  )
  expect(data.documents).toHaveLength(0)
})
