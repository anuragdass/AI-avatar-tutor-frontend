import { getLevel } from "./player"

const ASSETS = `${import.meta.env.BASE_URL}voice/`
/** A learner who thinks for a moment has not finished yet. */
const PAUSE_MS = 900
const NORMAL = {
  positiveSpeechThreshold: 0.4,
  negativeSpeechThreshold: 0.3,
  minSpeechMs: 250,
}
/** While the tutor speaks, only clear speech counts as an interruption. */
const CAUTIOUS = {
  positiveSpeechThreshold: 0.65,
  negativeSpeechThreshold: 0.45,
  minSpeechMs: 380,
}

export type MicrophoneEvents = {
  onSpeechStart: () => void
  onSpeechEnd: (recording: File) => void
  /** From 0 to 1, about 30 times a second. */
  onLevel: (level: number) => void
  /** It was unplugged, or the permission was taken back. */
  onLost: () => void
}

export type Microphone = {
  setMuted: (isMuted: boolean) => void
  setCautious: (isCautious: boolean) => void
  close: () => void
}

/** A reason that can be shown to the user. */
export class MicrophoneError extends Error {}

function explain(error: unknown): MicrophoneError {
  const name = error instanceof DOMException ? error.name : ""
  const reasons: Record<string, string> = {
    NotAllowedError:
      "The browser may not use your microphone. Allow it in the address bar, then try again.",
    NotFoundError: "No microphone was found. Connect one and try again.",
    NotReadableError:
      "Another app is using your microphone. Close it and try again.",
  }
  return new MicrophoneError(
    reasons[name] ?? "The microphone could not be started. Please try again."
  )
}

/** Ask for the microphone and report when somebody speaks. Recordings are only kept in memory. */
export async function openMicrophone(
  events: MicrophoneEvents
): Promise<Microphone> {
  if (!navigator.mediaDevices) {
    throw new MicrophoneError(
      "Browsers allow the microphone only on a secure (https) page."
    )
  }
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        autoGainControl: true,
        noiseSuppression: true,
      },
    })
  } catch (error) {
    throw explain(error)
  }
  const [track] = stream.getAudioTracks()
  try {
    // Large, so it loads only when somebody wants to talk.
    const { MicVAD, utils } = await import("@ricky0123/vad-web")
    let hasStarted = false
    const start = () => {
      if (!hasStarted) events.onSpeechStart()
      hasStarted = true
    }
    const detector = await MicVAD.new({
      model: "v5",
      baseAssetPath: ASSETS,
      onnxWASMBasePath: ASSETS,
      ortConfig: (ort) => {
        ort.env.logLevel = "error"
        ort.env.wasm.numThreads = 1 // more would need special headers from the web server
      },
      getStream: () => Promise.resolve(stream),
      redemptionMs: PAUSE_MS,
      ...NORMAL,
      onFrameProcessed: (_, frame) => events.onLevel(getLevel(frame)),
      // Not `onSpeechStart`, which also reports a cough or a click.
      onSpeechRealStart: start,
      onSpeechEnd: (samples) => {
        start() // the detector leaves it out when its settings change during the speech
        hasStarted = false
        const wav = utils.encodeWAV(samples, 1, 16000, 1, 16)
        events.onSpeechEnd(new File([wav], "speech.wav", { type: "audio/wav" }))
      },
    })
    track.addEventListener("ended", events.onLost)
    return {
      setMuted: (isMuted) => {
        track.enabled = !isMuted
      },
      setCautious: (isCautious) =>
        detector.setOptions(isCautious ? CAUTIOUS : NORMAL),
      close: () => {
        track.removeEventListener("ended", events.onLost)
        void detector.destroy()
      },
    }
  } catch (error) {
    track.stop()
    throw explain(error)
  }
}
