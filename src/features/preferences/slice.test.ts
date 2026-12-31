import { expect, it, vi } from "vitest"
import { createStore } from "@/app/store"
import { modelChosen, selectModel } from "./slice"

it("remembers the model after a reload", () => {
  createStore().dispatch(modelChosen("openai:new"))
  expect(selectModel(createStore().getState())).toBe("openai:new")
})

it.each(["not json", "null", '{"model":5}', "[]"])(
  "starts fresh when %s was stored",
  (stored) => {
    localStorage.setItem("preferences", stored)
    expect(selectModel(createStore().getState())).toBeNull()
  }
)

it("works when the browser does not allow storage", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("denied")
  })
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("denied")
  })
  const store = createStore()
  store.dispatch(modelChosen("openai:new"))
  expect(selectModel(store.getState())).toBe("openai:new")
})
