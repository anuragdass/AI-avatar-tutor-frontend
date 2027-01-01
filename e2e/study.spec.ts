import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const NOTES = `Volcanoes erupt magma, ash and gases. Magma that reaches the surface is called lava.
Lava is usually between 700 and 1200 degrees Celsius. Shield volcanoes have gentle slopes.`

const LONG_NAME = `${"a-scan-with-a-very-long-name-".repeat(4)}.txt`

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual(
    []
  )
}

test("a learner studies a file, from the first visit to deleting the account", async ({
  page,
}, info) => {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => {
    // The first question, who is signed in, is answered with 401.
    if (message.type() === "error" && !message.text().includes("401"))
      problems.push(message.text())
  })
  const shot = (name: string) =>
    page.screenshot({ path: info.outputPath(`${name}.png`) })
  const password = "correct horse battery"

  await page.goto("/")
  await page.getByRole("link", { name: "Create an account" }).click()
  await expect(
    page.getByRole("heading", { name: "Create an account" })
  ).toBeVisible()
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`)
  await page.getByLabel("Password").fill(password)
  await expectAccessible(page)
  await shot("1-register")
  await page.getByRole("button", { name: "Create account" }).click()

  await page.getByRole("button", { name: "Create a space" }).click()
  await page.getByLabel("Name").fill("Volcanoes")
  await page.getByRole("button", { name: "Create", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Volcanoes" })).toBeVisible()
  await page.getByLabel("Upload files").setInputFiles([
    {
      name: "volcanoes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(NOTES),
    },
    { name: LONG_NAME, mimeType: "text/plain", buffer: Buffer.from("  ") },
  ])
  await expect(page.getByText("Ready", { exact: true })).toBeVisible()
  await expect(page.getByText("Not readable")).toBeVisible()
  await expect(
    page.getByRole("button", { name: `Delete ${LONG_NAME}` })
  ).toBeInViewport({ ratio: 1 })
  await expectAccessible(page)
  await shot("2-space")

  await page.getByRole("button", { name: "New session", exact: true }).click()
  const log = page.getByRole("log")
  await expect(log).toHaveAttribute("aria-busy", "false")
  await expect(log).toContainText("Tutor:")

  const box = page.getByLabel("Your message")
  await box.fill("How hot is lava?")
  await box.press("Enter")
  await expect(log).toContainText("1200")
  await expect(log).toHaveAttribute("aria-busy", "false")
  await expect(log.getByRole("list", { name: "Sources" })).toContainText(
    "volcanoes.txt"
  )
  await expect(
    page.getByRole("heading", { name: "How hot is lava?" })
  ).toBeVisible()
  await expectAccessible(page)
  await shot("3-session")

  await log.getByRole("button", { name: "volcanoes.txt" }).first().click()
  const source = page.getByRole("dialog", { name: "volcanoes.txt" })
  await expect(source.getByText(/700 and 1200 degrees/)).toBeVisible()
  await expectAccessible(page)
  await shot("3-source")
  const file = page.waitForEvent("popup")
  await source.getByRole("link", { name: "Open the file" }).click()
  await expect((await file).locator("body")).toContainText("Shield volcanoes")
  await (await file).close()
  await page.keyboard.press("Escape")

  await box.fill(
    "Tell me everything about volcanoes, in as much detail as you can."
  )
  await box.press("Enter")
  await page.getByRole("button", { name: "Stop" }).click()
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible()

  await page.reload()
  await expect(log).toContainText("How hot is lava?") // the backend kept the session
  await page.emulateMedia({ colorScheme: "dark" })
  await expectAccessible(page)
  await shot("4-dark")
  await page.setViewportSize({ width: 390, height: 844 })
  await shot("5-phone")
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(390)
  await page.setViewportSize({ width: 1280, height: 720 })

  await page.getByRole("button", { name: "Account" }).click()
  await page.getByRole("menuitem", { name: "Delete account" }).click()
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Delete everything" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  expect(problems).toEqual([])
})
