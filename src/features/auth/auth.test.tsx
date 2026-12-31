import { screen, waitFor } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { expect, it } from "vitest"
import { space, startBackend, user as account } from "@/test/backend"
import { openApp } from "@/test/render"
import { failure, server, url } from "@/test/server"

it("asks to sign in, then continues to the page that was asked for", async () => {
  startBackend({ signedIn: false, spaces: [space()] })
  const { user } = openApp("/spaces/space1")
  await user.type(await screen.findByLabelText("Email"), "ada@example.com")
  await user.type(screen.getByLabelText("Password"), "correct horse")
  await user.click(screen.getByRole("button", { name: "Sign in" }))
  expect(await screen.findByRole("heading", { name: "Biology" })).toBeVisible()
})

it("explains a wrong password and keeps the email", async () => {
  startBackend({ signedIn: false })
  const { user } = openApp("/login")
  await user.type(await screen.findByLabelText("Email"), "ada@example.com")
  await user.type(screen.getByLabelText("Password"), "wrong{Enter}")
  expect(await screen.findByRole("alert")).toHaveTextContent("not correct")
  expect(screen.getByLabelText("Email")).toHaveValue("ada@example.com")
})

it("checks the form before sending it", async () => {
  startBackend({ signedIn: false })
  const { user } = openApp("/register")
  await user.type(await screen.findByLabelText("Email"), "ada")
  await user.type(screen.getByLabelText("Password"), "short")
  await user.click(screen.getByRole("button", { name: "Create account" }))
  expect(await screen.findByText(/valid email/i)).toBeVisible()
  expect(screen.getByText(/at least 12 characters/i)).toBeVisible()
  expect(screen.getByLabelText("Email")).toBeInvalid()
})

it("signs a new user in at once when no confirmation is needed", async () => {
  startBackend({ signedIn: false })
  server.use(
    http.post(url("/auth/register"), () =>
      HttpResponse.json({ message: "ok" }, { status: 202 })
    ),
    http.post(url("/auth/login"), () => HttpResponse.json(account))
  )
  const { user, router } = openApp("/register")
  await user.type(await screen.findByLabelText("Email"), "ada@example.com")
  await user.type(screen.getByLabelText("Password"), "a long password{Enter}")
  await waitFor(() => expect(router.state.location.pathname).toBe("/"))
})

it("asks a new user to confirm the email when that is needed", async () => {
  startBackend({ signedIn: false })
  server.use(
    http.post(url("/auth/register"), () =>
      HttpResponse.json({ message: "ok" }, { status: 202 })
    ),
    http.post(url("/auth/login"), () =>
      failure(403, "email_not_verified", "Confirm it first.")
    )
  )
  const { user } = openApp("/register")
  await user.type(await screen.findByLabelText("Email"), "ada@example.com")
  await user.type(screen.getByLabelText("Password"), "a long password{Enter}")
  expect(await screen.findByText(/check your email/i)).toBeVisible()
})

it("confirms an email only when asked, and removes the token from the address", async () => {
  startBackend({ signedIn: false })
  const tokens: unknown[] = []
  server.use(
    http.post(url("/auth/verify-email"), async ({ request }) => {
      tokens.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    })
  )
  const { user, router } = openApp("/verify-email#token=abc")
  const button = await screen.findByRole("button", { name: "Confirm my email" })
  await waitFor(() => expect(router.state.location.hash).toBe(""))
  expect(tokens).toEqual([])
  await user.click(button)
  expect(await screen.findByText(/email is confirmed/i)).toBeVisible()
  expect(tokens).toEqual([{ token: "abc" }])
})

it("resets a password", async () => {
  startBackend({ signedIn: false })
  const sent: unknown[] = []
  server.use(
    http.post(url("/auth/reset-password"), async ({ request }) => {
      sent.push(await request.json())
      return new HttpResponse(null, { status: 204 })
    })
  )
  const { user } = openApp("/reset-password#token=abc")
  await user.type(
    await screen.findByLabelText("New password"),
    "another long one{Enter}"
  )
  expect(await screen.findByText(/password is changed/i)).toBeVisible()
  expect(sent).toEqual([{ token: "abc", password: "another long one" }])
})

it.each(["/verify-email", "/reset-password"])(
  "explains a link without a token (%s)",
  async (path) => {
    startBackend({ signedIn: false })
    openApp(path)
    expect(await screen.findByText(/link is not complete/i)).toBeVisible()
  }
)

it("returns to the sign-in page when the sign-in has expired", async () => {
  const data = startBackend({ spaces: [space()] })
  const { user, router } = openApp("/")
  await screen.findByRole("link", { name: "Biology" })
  data.signedIn = false
  server.use(
    http.get(url("/spaces/:id"), () =>
      failure(401, "not_authenticated", "Sign in.")
    )
  )
  await user.click(screen.getByRole("link", { name: "Biology" }))
  await waitFor(() => expect(router.state.location.pathname).toBe("/login"))
})

it("forgets everything on signing out", async () => {
  startBackend({ spaces: [space()] })
  const { user, router, store } = openApp("/")
  await screen.findByRole("link", { name: "Biology" })
  await user.click(screen.getByRole("button", { name: /ada@example.com/ }))
  await user.click(await screen.findByRole("menuitem", { name: "Sign out" }))
  await waitFor(() => expect(router.state.location.pathname).toBe("/login"))
  expect(JSON.stringify(store.getState())).not.toContain("Biology")
})

it("offers to try again when the server cannot be reached", async () => {
  startBackend({ spaces: [space()] })
  server.use(
    http.get(url("/auth/me"), () => HttpResponse.error(), { once: true })
  )
  const { user } = openApp("/")
  expect(await screen.findByText(/could not reach the server/i)).toBeVisible()
  await user.click(screen.getByRole("button", { name: "Try again" }))
  expect(await screen.findByRole("link", { name: "Biology" })).toBeVisible()
})

it("deletes the account only with the password", async () => {
  startBackend()
  server.use(
    http.post(url("/auth/delete-account"), async ({ request }) => {
      const { password } = (await request.json()) as { password: string }
      return password === "correct horse"
        ? new HttpResponse(null, { status: 204 })
        : failure(403, "wrong_password", "The password is not correct.")
    })
  )
  const { user, router } = openApp("/")
  await user.click(
    await screen.findByRole("button", { name: /ada@example.com/ })
  )
  await user.click(
    await screen.findByRole("menuitem", { name: "Delete account" })
  )
  const password = await screen.findByLabelText("Password")
  await user.type(password, "guess{Enter}")
  expect(await screen.findByRole("alert")).toHaveTextContent("not correct")
  await user.clear(password)
  await user.type(password, "correct horse{Enter}")
  await waitFor(() => expect(router.state.location.pathname).toBe("/login"))
})

it("sends a link to choose a new password", async () => {
  startBackend({ signedIn: false })
  const sent: unknown[] = []
  server.use(
    http.post(url("/auth/forgot-password"), async ({ request }) => {
      sent.push(await request.json())
      return HttpResponse.json({ message: "ok" }, { status: 202 })
    })
  )
  const { user } = openApp("/login")
  await user.click(await screen.findByRole("link", { name: /forgot/i }))
  await screen.findByRole("heading", { name: /forgot/i })
  await user.type(screen.getByLabelText("Email"), "ada@example.com{Enter}")
  expect(
    await screen.findByRole("heading", { name: /check your email/i })
  ).toBeVisible()
  expect(sent).toEqual([{ email: "ada@example.com" }])
})
