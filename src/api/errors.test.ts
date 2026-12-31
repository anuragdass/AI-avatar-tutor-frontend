import { expect, it } from "vitest"
import { getErrorCode, getErrorMessage, hasStatus } from "./errors"

const known = {
  status: 409,
  data: { error: { code: "session_busy", message: "Still answering." } },
}

it.each([
  [known, "Still answering."],
  [{ status: "FETCH_ERROR", error: "TypeError" }, /could not reach/i],
  [
    {
      status: "PARSING_ERROR",
      originalStatus: 413,
      data: "Too large",
      error: "",
    },
    /too large/i,
  ],
  [{ status: 502, data: "<html>" }, /went wrong/i],
  [new Error("secret detail"), /went wrong/i],
  [undefined, /went wrong/i],
])("explains %j", (error, message) => {
  expect(getErrorMessage(error)).toMatch(message)
})

it("shows which field the backend refused", () => {
  const details = [{ loc: ["body", "password"], msg: "Too short", type: "x" }]
  const error = {
    code: "validation_error",
    message: "The request is not valid.",
    details,
  }
  expect(getErrorMessage({ status: 422, data: { error } })).toBe(
    "password: Too short"
  )
})

it("tells errors apart", () => {
  expect(getErrorCode(known)).toBe("session_busy")
  expect(getErrorCode(new Error())).toBeUndefined()
  expect(hasStatus(known, 409)).toBe(true)
  expect(hasStatus(null, 409)).toBe(false)
})
