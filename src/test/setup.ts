import "@testing-library/jest-dom/vitest"
import { cleanup, configure } from "@testing-library/react"
import { afterAll, afterEach, beforeAll } from "vitest"
import { Blob, File } from "node:buffer"
import { server } from "./server"

// Pages load on demand, which takes longer when many tests run at once.
configure({ asyncUtilTimeout: 4000 })

// Vitest cannot send the files of this jsdom version, so use everything from Node instead.
const empty = new Response("", {
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
})
Object.assign(globalThis, {
  Blob,
  File,
  FormData: (await empty.formData()).constructor,
  Request: Object.getPrototypeOf(Request) as typeof Request,
})

beforeAll(() => server.listen({ onUnhandledFrame: "error" }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

// jsdom has no layout, so it lacks what the components use for it.
window.matchMedia ??= (query) =>
  ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }) as unknown as MediaQueryList
window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.scrollIntoView ??= () => {}
Element.prototype.hasPointerCapture ??= () => false

// jsdom cannot draw. It would print a warning for each picture.
HTMLCanvasElement.prototype.getContext = () => null
