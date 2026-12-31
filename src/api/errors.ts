type ErrorBody = {
  code: string
  message: string
  details?: { loc: (string | number)[]; msg: string }[]
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

/** The backend's error, when it answered with one. */
function getBody(error: unknown): ErrorBody | undefined {
  if (!isObject(error) || !isObject(error.data) || !isObject(error.data.error))
    return undefined
  return error.data.error as ErrorBody
}

export function getErrorCode(error: unknown): string | undefined {
  return getBody(error)?.code
}

export function hasStatus(error: unknown, status: number): boolean {
  return (
    isObject(error) &&
    (error.status === status || error.originalStatus === status)
  )
}

/** A sentence that is safe to show. Backend messages are written for users. */
export function getErrorMessage(error: unknown): string {
  const body = getBody(error)
  const detail = body?.details?.[0]
  if (detail) return `${detail.loc.at(-1)}: ${detail.msg}`
  if (body) return body.message
  if (hasStatus(error, 413)) return "The file is too large."
  if (isObject(error) && error.status === "FETCH_ERROR") {
    return "We could not reach the server. Check your connection and try again."
  }
  return "Something went wrong. Please try again."
}
