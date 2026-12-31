import { useNavigate } from "react-router"
import { useAppDispatch } from "@/app/store"
import { signedOut } from "./actions"

/** Forget the user and go to the sign-in page. */
export function useLeave() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  return async () => {
    // First leave the pages that need a user, or they would ask for their data again.
    await navigate("/login", { replace: true })
    dispatch(signedOut())
  }
}
