import {
  CaptionsIcon,
  CaptionsOffIcon,
  MicIcon,
  MicOffIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { useEffect, useState, useSyncExternalStore } from "react"
import { useAppSelector, useAppStore } from "@/app/store"
import { Button } from "@/components/ui/button"
import { selectTurn } from "@/features/sessions/slice"
import { cn } from "@/lib/utils"
import { LiveCaption } from "./live-caption"
import { Orb } from "./orb"
import { VoiceSession, type VoicePhase } from "./voice-session"

const STATUS: Record<VoicePhase, string> = {
  starting: "Connecting",
  listening: "Listening",
  hearing: "Hearing you",
  thinking: "Thinking",
  speaking: "Speaking",
}

/** Fills the page while the user talks with the tutor. Always dark, so that the voice stands out. */
export function VoiceStage({
  sessionId,
  title,
  transcript,
  onEnd,
}: {
  sessionId: string
  title: string
  transcript: ReactNode
  onEnd: () => void
}) {
  const store = useAppStore()
  const [voice] = useState(() => new VoiceSession(store, sessionId))
  const [hasTranscript, setHasTranscript] = useState(false)
  const { phase, isMuted, notice, error } = useSyncExternalStore(
    voice.subscribe,
    voice.getState
  )
  const question = useAppSelector(
    (state) => selectTurn(state, sessionId)?.content
  )
  useEffect(() => {
    void voice.start()
    return voice.end
  }, [voice])

  const canInterrupt = phase === "speaking" || phase === "thinking"
  const isOff = isMuted && !canInterrupt
  return (
    <section
      aria-label="Voice session"
      className="dark absolute inset-0 z-20 flex animate-in flex-col overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,oklch(0.27_0.04_185),oklch(0.16_0.018_190)_65%)] duration-300 fade-in"
    >
      <header className="flex h-16 shrink-0 items-center gap-3 px-4 md:px-6">
        <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          {title}
        </p>
        <Button
          variant="ghost"
          size="lg"
          aria-pressed={hasTranscript}
          onClick={() => setHasTranscript(!hasTranscript)}
        >
          {hasTranscript ? <CaptionsOffIcon /> : <CaptionsIcon />}
          Transcript
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            hasTranscript && "max-lg:hidden"
          )}
        >
          <div className="[container-type:size] grid min-h-0 flex-1 place-items-center">
            <Orb
              phase={error ? "starting" : phase}
              getLevels={voice.getLevels}
              className="w-[min(100cqw,100cqh,30rem)]"
            />
          </div>
          <div className="mx-auto flex h-52 w-full max-w-2xl flex-col items-center gap-3 px-6 text-center">
            {error ? (
              <div role="alert" className="grid justify-items-center gap-4">
                <p className="max-w-md text-balance">{error}</p>
                <Button size="lg" onClick={() => void voice.start()}>
                  Try again
                </Button>
              </div>
            ) : (
              <>
                <p
                  role="status"
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  {isOff && <MicOffIcon className="size-4" aria-hidden />}
                  {isOff ? "Your microphone is off" : STATUS[phase]}
                </p>
                {phase === "speaking" && (
                  <LiveCaption getCaption={voice.getCaption} />
                )}
                {phase === "thinking" && question && (
                  <p dir="auto" className="line-clamp-3 text-xl text-balance">
                    “{question}”
                  </p>
                )}
                {phase === "listening" && !isMuted && !notice && (
                  <p className="text-xl text-balance">
                    Ask me anything about your files
                  </p>
                )}
                {notice && (
                  <p
                    role="status"
                    className="max-w-md text-sm text-balance text-muted-foreground"
                  >
                    {notice}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
        {hasTranscript && (
          <div className="flex min-w-0 flex-1 flex-col border-white/10 lg:max-w-md lg:border-l">
            {transcript}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-start justify-center gap-6 px-4 pt-4 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <Control
          label={isMuted ? "Unmute" : "Mute"}
          isPressed={isMuted}
          isDisabled={phase === "starting"}
          onClick={() => voice.setMuted(!isMuted)}
        >
          {isMuted ? <MicOffIcon /> : <MicIcon />}
        </Control>
        <Control
          label="Interrupt"
          isDisabled={!canInterrupt}
          onClick={() => void voice.interrupt()}
        >
          <SquareIcon className="fill-current" />
        </Control>
        <Control label="End" isDanger onClick={onEnd}>
          <XIcon />
        </Control>
      </div>
    </section>
  )
}

function Control({
  label,
  isPressed,
  isDisabled,
  isDanger,
  onClick,
  children,
}: {
  label: string
  isPressed?: boolean
  isDisabled?: boolean
  isDanger?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className="group grid w-16 justify-items-center gap-2 text-xs text-muted-foreground outline-none disabled:opacity-40"
    >
      <span
        className={cn(
          "grid size-14 place-items-center rounded-full bg-white/10 text-foreground transition-[background-color,scale] group-hover:bg-white/15 group-focus-visible:ring-3 group-focus-visible:ring-ring group-active:scale-95 group-disabled:bg-white/10 [&_svg]:size-5",
          isPressed && "bg-white text-black group-hover:bg-white/90",
          isDanger &&
            "bg-[oklch(0.58_0.2_25)] group-hover:bg-[oklch(0.63_0.2_25)]"
        )}
      >
        {children}
      </span>
      {label}
    </button>
  )
}
