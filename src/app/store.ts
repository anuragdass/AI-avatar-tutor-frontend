import {
  combineSlices,
  configureStore,
  createListenerMiddleware,
  type ThunkAction,
  type UnknownAction,
} from "@reduxjs/toolkit"
import { setupListeners } from "@reduxjs/toolkit/query"
import { useDispatch, useSelector, useStore } from "react-redux"
import { api } from "@/api"
import { signedOut } from "@/features/auth/actions"
import {
  modelChosen,
  preferencesSlice,
  savePreferences,
} from "@/features/preferences/slice"
import type { RunningReply } from "@/features/sessions/conversation"
import { sessionsSlice } from "@/features/sessions/slice"

const rootReducer = combineSlices(api, preferencesSlice, sessionsSlice)

export type RootState = ReturnType<typeof rootReducer>

/** What thunks need but the state cannot hold, because it is not plain data. */
type ThunkExtra = { running: Map<string, RunningReply> }

export function createStore() {
  // Side effects of actions, so that reducers stay pure.
  const listener = createListenerMiddleware<RootState>()
  listener.startListening({
    actionCreator: modelChosen,
    effect: (_, { getState }) => savePreferences(getState().preferences),
  })
  listener.startListening({
    actionCreator: signedOut,
    effect: (_, { dispatch }) => {
      dispatch(api.util.resetApiState())
    },
  })
  const store = configureStore({
    reducer: rootReducer,
    middleware: (getDefault) =>
      getDefault({
        thunk: { extraArgument: { running: new Map() } satisfies ThunkExtra },
      })
        .prepend(listener.middleware)
        .concat(api.middleware),
  })
  setupListeners(store.dispatch)
  return store
}

export type AppStore = ReturnType<typeof createStore>
export type AppDispatch = AppStore["dispatch"]
export type AppThunk<Result = void> = ThunkAction<
  Result,
  RootState,
  ThunkExtra,
  UnknownAction
>

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppStore = useStore.withTypes<AppStore>()
export const useAppSelector = useSelector.withTypes<RootState>()
