import { useNavigate } from "react-router"
import { toast } from "sonner"
import { useCreateSessionMutation } from "@/api"
import { getErrorMessage } from "@/api/errors"

const TALK = { talk: true }

/** Whether the page was opened to talk, and not to write. */
export const wantsToTalk = (state: unknown) =>
  (state as typeof TALK | null)?.talk === true

export function useStartSession(spaceId: string) {
  const [createSession, { isLoading }] = useCreateSessionMutation()
  const navigate = useNavigate()
  async function start({ talk = false } = {}) {
    try {
      const session = await createSession({
        spaceId,
        studySessionCreate: {},
      }).unwrap()
      await navigate(`/spaces/${spaceId}/sessions/${session.id}`, {
        state: talk ? TALK : null,
      })
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }
  return { start, isStarting: isLoading }
}
