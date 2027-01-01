import { HandIcon, MicIcon, MicOffIcon, PhoneOffIcon } from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useAppStore } from "@/app/store"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { VoiceSession, type VoicePhase } from "./voice-session"

const STATUS: Record<VoicePhase, string> = {
  starting: "Starting the microphone",
  listening: "Listening",
  hearing: "Listening to you",
  thinking: "Thinking",
  speaking: "Speaking",
}

/** Takes the place of the text box while the user talks with the tutor. */
export function VoiceBar({
  sessionId,
  onEnd,
}: {
  sessionId: string
  onEnd: () => void
}) {
  const store = useAppStore()
  const level = useRef<HTMLSpanElement>(null)
  const [voice] = useState(() => new VoiceSession(store, sessionId))
  const { phase, isMuted, notice, error } = useSyncExternalStore(
    voice.subscribe,
    voice.getState
  )
  useEffect(() => {
    voice.watchLevel((value) =>
      level.current?.style.setProperty("scale", String(1 + value))
    )
    void voice.start()
    return voice.end
  }, [voice])

  const isTutorsTurn = phase === "speaking" || phase === "thinking"
  return (
    <section
      aria-label="Voice session"
      className="border-t bg-background pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto grid max-w-2xl gap-3 px-4 md:px-6">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          notice && (
            <p role="status" className="text-sm text-muted-foreground">
              {notice}
            </p>
          )
        )}
        <div className="flex items-center justify-end gap-2">
          {!error && (
            <p
              role="status"
              className="flex min-w-0 flex-1 items-center gap-1 leading-tight sm:gap-3"
            >
              <span
                aria-hidden
                className="relative grid size-11 shrink-0 place-items-center"
              >
                <span
                  ref={level}
                  className="absolute size-5 rounded-full bg-primary/25"
                />
                <span
                  className={cn(
                    "size-5 rounded-full bg-primary transition-opacity",
                    phase === "starting" && "opacity-40",
                    isTutorsTurn && "motion-safe:animate-pulse",
                    isMuted && !isTutorsTurn && "bg-muted-foreground"
                  )}
                />
              </span>
              {isMuted && !isTutorsTurn
                ? "Your microphone is off"
                : STATUS[phase]}
            </p>
          )}
          {error ? (
            <Button
              variant="outline"
              className="h-11"
              onClick={() => void voice.start()}
            >
              Try again
            </Button>
          ) : (
            <>
              {isTutorsTurn && (
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={() => void voice.interrupt()}
                >
                  <HandIcon
                    data-icon="inline-start"
                    aria-hidden
                    className="max-sm:hidden"
                  />
                  Interrupt
                </Button>
              )}
              <Button
                variant="outline"
                className="size-11"
                aria-label="Mute"
                aria-pressed={isMuted}
                disabled={phase === "starting"}
                onClick={() => voice.setMuted(!isMuted)}
              >
                {isMuted ? <MicOffIcon /> : <MicIcon />}
              </Button>
            </>
          )}
          <Button variant="destructive" className="h-11" onClick={onEnd}>
            <PhoneOffIcon
              data-icon="inline-start"
              aria-hidden
              className="max-sm:hidden"
            />
            End
          </Button>
        </div>
      </div>
    </section>
  )
}
