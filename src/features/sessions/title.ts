import type { StudySessionRead } from "@/api"

/** The backend names a session after its first message. */
export function getTitle(session: Pick<StudySessionRead, "title">): string {
  return session.title ?? "New session"
}
