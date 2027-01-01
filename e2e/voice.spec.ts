import { execFileSync } from "node:child_process"
import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const NOTES = `Volcanoes erupt magma, ash and gases. Magma that reaches the surface is called lava.
Lava is usually between 700 and 1200 degrees Celsius. Shield volcanoes have gentle slopes.`
const PASSWORD = "correct horse battery"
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

async function startTalking(page: Page) {
  await page.goto("/register")
  await page.getByLabel("Email").fill(`e2e-${Date.now()}@example.com`)
  await page.getByLabel("Password").fill(PASSWORD)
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
  await page.getByRole("button", { name: "New session", exact: true }).click()
  await expect(page.getByRole("log")).toHaveAttribute("aria-busy", "false")
  await page.getByRole("button", { name: "Talk" }).click()
  const stage = page.getByRole("region", { name: "Voice session" })
  await stage.getByRole("button", { name: "Transcript" }).click()
  return { stage, log: page.getByRole("log") }
}

async function deleteAccount(page: Page) {
  await page.getByRole("button", { name: "Account" }).click()
  await page.getByRole("menuitem", { name: "Delete account" }).click()
  await page.getByLabel("Password").fill(PASSWORD)
  await page.getByRole("button", { name: "Delete everything" }).click()
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible()
}

test("a learner asks by voice and hears the answer", async ({ page }, info) => {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  const shot = (name: string) =>
    page.screenshot({ path: info.outputPath(`${name}.png`) })
  const { stage, log } = await startTalking(page)
  await expect(log).toContainText(/You: .*lava/i) // a small model mishears some words
  await expect(stage).toContainText("Speaking")
  await shot("transcript")
  await stage.getByRole("button", { name: "Transcript" }).click()
  await shot("speaking")
  await page.setViewportSize({ width: 390, height: 844 })
  await shot("phone")
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(390)
  await page.setViewportSize({ width: 1280, height: 720 })
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual(
    []
  )
  // The voice reads to the end by itself, and then it is the learner's turn.
  await expect(stage.getByText("Listening", { exact: true })).toBeVisible()
  await shot("listening")
  await stage.getByRole("button", { name: "End" }).click()
  // Not the temperature: a misheard question gets another answer from the same file.
  await expect(log).toContainText(/You: .*Tutor: .*lava/is)
  await expect(page.getByLabel("Your message")).toBeVisible()
  await deleteAccount(page)
  expect(problems).toEqual([])
})

test("the tutor never answers its own voice", async ({ page }) => {
  // The worst case: all that the page plays goes straight into the microphone, and nothing
  // cancels it.
  await page.addInitScript(() => {
    const echoes: MediaStream[] = []
    const connect = AudioNode.prototype.connect as (
      this: AudioNode,
      ...to: unknown[]
    ) => unknown
    AudioNode.prototype.connect = function (this: AudioNode, ...to: unknown[]) {
      if (to[0] === this.context.destination) {
        const echo = (
          this.context as AudioContext
        ).createMediaStreamDestination()
        connect.call(this, echo)
        echoes.push(echo.stream)
      }
      return connect.apply(this, to)
    } as typeof AudioNode.prototype.connect
    const devices = navigator.mediaDevices
    const getUserMedia = devices.getUserMedia.bind(devices)
    devices.getUserMedia = async (wanted) => {
      const mixer = new AudioContext()
      const mixed = mixer.createMediaStreamDestination()
      for (const stream of [await getUserMedia(wanted), ...echoes])
        mixer.createMediaStreamSource(stream).connect(mixed)
      return mixed.stream
    }
  })
  const { stage, log } = await startTalking(page)
  await expect(log).toContainText(/You: .*lava/i)
  await expect(stage).toContainText("Speaking")
  await expect(stage.getByText("Listening", { exact: true })).toBeVisible()
  await page.waitForTimeout(4000) // an answer to itself would begin now
  expect((await log.innerText()).match(/You:/g)).toHaveLength(1)
  // Not the temperature: a misheard question gets another answer from the same file.
  await expect(log).toContainText(/You: .*Tutor: .*lava/is)
  await expect(log).not.toContainText("Stopped")
  await stage.getByRole("button", { name: "End" }).click()
  await deleteAccount(page)
})
