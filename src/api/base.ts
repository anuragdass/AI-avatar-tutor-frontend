import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react"

/** Empty during development, when Vite passes requests on to the backend. */
export const API_URL = import.meta.env.VITE_API_URL ?? ""

const request = fetchBaseQuery({
  // Node, which runs the tests, needs a full address.
  baseUrl: API_URL || window.location.origin,
  credentials: "include",
})

/** When a sign-in has expired, ask who is signed in. The answer leads to the sign-in page. */
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, options) => {
  const result = await request(args, api, options)
  if (
    result.error?.status === 401 &&
    api.type === "query" &&
    api.endpoint !== "getMe"
  ) {
    api.dispatch(baseApi.util.invalidateTags(["Me"]))
  }
  return result
}

export const baseApi = createApi({
  baseQuery,
  tagTypes: ["Me", "Space", "Document", "Session", "Message"],
  endpoints: () => ({}),
})
