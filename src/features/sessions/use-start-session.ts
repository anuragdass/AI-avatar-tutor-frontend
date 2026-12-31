import { useNavigate } from "react-router"
import { toast } from "sonner"
import { useCreateSessionMutation } from "@/api"
import { getErrorMessage } from "@/api/errors"

export function useStartSession(spaceId: string) {
  const [createSession, { isLoading }] = useCreateSessionMutation()
  const navigate = useNavigate()
  async function start() {
    try {
      const session = await createSession({
        spaceId,
        studySessionCreate: {},
      }).unwrap()
      await navigate(`/spaces/${spaceId}/sessions/${session.id}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }
  return { start, isStarting: isLoading }
}
