import { useAppDispatch } from "@/app/store"
import { Button } from "@/components/ui/button"
import { sendMessage } from "./conversation"

const SUGGESTIONS = [
  "Give me an overview",
  "Explain the main idea simply",
  "Quiz me on this",
]

/** For a user who has just arrived and does not know what to ask. */
export function Suggestions({ sessionId }: { sessionId: string }) {
  const dispatch = useAppDispatch()
  return (
    <div className="flex flex-wrap gap-2 pl-10.5">
      {SUGGESTIONS.map((content) => (
        <Button
          key={content}
          variant="outline"
          className="h-9 rounded-full bg-card px-4 font-normal"
          onClick={() => void dispatch(sendMessage({ sessionId, content }))}
        >
          {content}
        </Button>
      ))}
    </div>
  )
}
