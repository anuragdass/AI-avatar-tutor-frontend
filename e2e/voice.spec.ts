import { execFileSync } from "node:child_process"
import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

const NOTES = `Volcanoes erupt magma, ash and gases. Magma that reaches the surface is called lava.
Lava is usually between 700 and 1200 degrees Celsius. Shield volcanoes have gentle slopes.`
const SPEECH = "test-results/question.wav"

// Chrome plays this file as the microphone, over and over. `say` is part of macOS.
test.skip(process.platform !== "darwin", "needs the voices of macOS")
test.use({
  permissions: ["microphone"],
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${SPEECH}%noloop`,
    ],
  },
})

test.beforeAll(() => {
  const question = "[[slnc 1500]] How hot is lava? [[slnc 3000]]"
  const format = ["--file-format=WAVE", "--data-format=LEI16@48000"]
  execFileSync("mkdir", ["-p", "test-results"])
  execFileSync("say", ["-v", "Daniel", ...format, "-o", SPEECH, question])
})

test("a learner asks by voice and hears the answer", async ({ page }, info) => {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  const password = "correct horse battery"
  await page.goto("/register")
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Create account" }).click()
  await page.getByRole("button", { name: "Create a space" }).click()
  await page.getByLabel("Name").fill("Volcanoes")
  await page.getByRole("button", { name: "Create", exact: true }).click()
  await page.getByLabel("Upload files").setInputFiles({
    name: "volcanoes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from(NOTES),
  })
  await expect(page.getByText("Ready", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "New session" }).click()
  const log = page.getByRole("log")
  await expect(log).toHaveAttribute("aria-busy", "false")

  await page.getByRole("button", { name: "Talk" }).click()
  const bar = page.getByRole("region", { name: "Voice session" })
  await expect(bar).toContainText("Listening")
  await expect(log).toContainText(/You: .*is lava/i) // a small model mishears some words
  await expect(bar).toContainText("Speaking")
  await page.screenshot({ path: info.outputPath("speaking.png") })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: info.outputPath("phone.png") })
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(390)
  await page.setViewportSize({ width: 1280, height: 720 })
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual(
    []
  )
  await expect(log).toContainText("1200")
  // The voice reads to the end by itself, and then it is the learner's turn.
  await expect(bar.getByText("Listening", { exact: true })).toBeVisible()

  await bar.getByRole("button", { name: "End" }).click()
  await expect(page.getByLabel("Your message")).toBeVisible()

  await page.getByRole("button", { name: /@example.com/ }).click()
  await page.getByRole("menuitem", { name: "Delete account" }).click()
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Delete everything" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
  expect(problems).toEqual([])
})
