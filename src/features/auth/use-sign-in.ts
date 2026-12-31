import { useLocation, useNavigate } from "react-router"
import { api, useLogInMutation } from "@/api"
import { useAppDispatch } from "@/app/store"

/** Sign in and continue to the page that asked for it. Rejects with the backend's error. */
export function useSignIn() {
  const [logIn] = useLogInMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { from?: string } | null }

  return async (credentials: { email: string; password: string }) => {
    const user = await logIn({ loginRequest: credentials }).unwrap()
    await dispatch(api.util.upsertQueryData("getMe", undefined, user))
    await navigate(state?.from ?? "/", { replace: true })
  }
}
