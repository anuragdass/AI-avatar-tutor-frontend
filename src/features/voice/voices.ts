/** Languages by their letters, the most likely one first. Latin letters do not tell. */
const SCRIPTS: [RegExp, string[]][] = [
  [/\p{Script=Devanagari}/u, ["hi", "mr", "ne"]],
  [/\p{Script=Arabic}/u, ["ar", "ur", "fa"]],
  [/\p{Script=Bengali}/u, ["bn"]],
  [/\p{Script=Tamil}/u, ["ta"]],
  [/\p{Script=Telugu}/u, ["te"]],
  [/\p{Script=Gujarati}/u, ["gu"]],
  [/\p{Script=Cyrillic}/u, ["ru", "uk", "bg"]],
  [/\p{Script=Greek}/u, ["el"]],
  [/\p{Script=Hebrew}/u, ["he"]],
  [/\p{Script=Thai}/u, ["th"]],
  [/\p{Script=Hangul}/u, ["ko"]],
  [/[\p{Script=Hiragana}\p{Script=Katakana}]/u, ["ja"]],
  [/\p{Script=Han}/u, ["zh", "ja"]],
]

/** Some systems offer these beside their normal voices. Most are jokes. */
const ODD_VOICES =
  /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/

const base = (tag: string) => tag.split(/[-_]/)[0].toLowerCase()

/** The language code to read a text in. `name` is the backend's, such as "Hindi". */
export function findLanguage(
  text: string,
  name: string | null,
  voices: SpeechSynthesisVoice[]
): string {
  const names = new Intl.DisplayNames(["en"], { type: "language" })
  const named = voices
    .map(({ lang }) => base(lang))
    .find((code) => names.of(code) === name)
  const written = SCRIPTS.find(([letters]) => letters.test(text))?.[1]
  if (!written) return named ?? "en"
  return named && written.includes(named) ? named : written[0]
}

/** The most natural voice for a language, or undefined when the device has none. */
export function pickVoice(
  voices: SpeechSynthesisVoice[],
  language: string,
  preferred: readonly string[] = navigator.languages
): SpeechSynthesisVoice | undefined {
  const score = (voice: SpeechSynthesisVoice) =>
    // Other voices send the text to a company's servers.
    (voice.localService ? 16 : 0) +
    (ODD_VOICES.test(voice.name) ? 0 : 8) +
    (/premium|enhanced|natural|siri/i.test(voice.name) ? 4 : 0) +
    (preferred.includes(voice.lang.replace("_", "-")) ? 2 : 0) +
    (voice.default ? 1 : 0)
  return voices
    .filter(({ lang }) => base(lang) === language)
    .sort((a, b) => score(b) - score(a))[0]
}

/** Browsers load their voices late. Some never say that there are none. */
export async function loadVoices(timeoutMs = 1000): Promise<void> {
  if (speechSynthesis.getVoices().length > 0) return
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, timeoutMs)
    speechSynthesis.addEventListener(
      "voiceschanged",
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true }
    )
  })
}
