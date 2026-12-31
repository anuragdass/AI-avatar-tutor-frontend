import { createSlice, type PayloadAction } from "@reduxjs/toolkit"
import { z } from "zod"

const STORAGE_KEY = "preferences"

const schema = z.object({
  /** Null means the backend's default. */
  model: z.string().nullable(),
})

export type Preferences = z.infer<typeof schema>

export function loadPreferences(): Preferences {
  try {
    return schema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? ""))
  } catch {
    return { model: null } // nothing stored, something else, or storage is not allowed
  }
}

export function savePreferences(preferences: Preferences) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
  } catch {
    // Not allowed: the choice then lasts until the page is closed.
  }
}

export const preferencesSlice = createSlice({
  name: "preferences",
  initialState: loadPreferences,
  reducers: {
    modelChosen: (state, action: PayloadAction<string | null>) => {
      state.model = action.payload
    },
  },
  selectors: { selectModel: (state) => state.model },
})

export const { modelChosen } = preferencesSlice.actions
export const { selectModel } = preferencesSlice.selectors
