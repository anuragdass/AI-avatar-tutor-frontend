import { createAction } from "@reduxjs/toolkit"

/** Everything the app holds about the user is forgotten. */
export const signedOut = createAction("auth/signedOut")
