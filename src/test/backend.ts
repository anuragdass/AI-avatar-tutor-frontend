import { http, HttpResponse } from "msw"
import type {
  DocumentRead,
  MessageRead,
  PassageRead,
  SpaceRead,
  StudySessionRead,
} from "@/api"
import { failure, server, url } from "./server"

const NOW = "2026-12-31T12:00:00Z"

export const user = { id: "u1", email: "ada@example.com" }

export function space(values: Partial<SpaceRead> = {}): SpaceRead {
  return {
    id: "space1",
    name: "Biology",
    created_at: NOW,
    last_active_at: NOW,
    ...values,
  }
}

export function session(
  values: Partial<StudySessionRead> = {}
): StudySessionRead {
  return {
    id: "s1",
    space_id: "space1",
    title: "Cells",
    created_at: NOW,
    last_active_at: NOW,
    ...values,
  }
}

export function document(values: Partial<DocumentRead> = {}): DocumentRead {
  return {
    id: crypto.randomUUID(),
    space_id: "space1",
    filename: "cells.pdf",
    kind: "text",
    size_bytes: 2048,
    status: "ready",
    error: null,
    summary: "About cells",
    chunk_count: 3,
    created_at: NOW,
    updated_at: NOW,
    ...values,
  }
}

/** Behaves like the real backend for one user. Tests change `data` to set the scene. */
export function startBackend(initial: Partial<BackendData> = {}) {
  const data: BackendData = {
    signedIn: true,
    spaces: [],
    documents: [],
    sessions: [],
    messages: [],
    passages: [],
    ...initial,
  }
  const noContent = () => new HttpResponse(null, { status: 204 })
  const missing = () => failure(404, "not_found", "It does not exist.")
  const find = <T extends { id: string }>(items: T[], id: unknown) =>
    items.find((item) => item.id === id)

  server.use(
    http.get(url("/auth/me"), () =>
      data.signedIn
        ? HttpResponse.json(user)
        : failure(401, "not_authenticated", "Sign in to continue.")
    ),
    http.post(url("/auth/login"), async ({ request }) => {
      const { password } = (await request.json()) as { password: string }
      if (password !== "correct horse") {
        return failure(
          401,
          "invalid_credentials",
          "The email or password is not correct."
        )
      }
      data.signedIn = true
      return HttpResponse.json(user)
    }),
    http.post(url("/auth/logout"), () => {
      data.signedIn = false
      return noContent()
    }),

    http.get(url("/spaces"), () => HttpResponse.json(data.spaces)),
    http.post(url("/spaces"), async ({ request }) => {
      const { name } = (await request.json()) as { name: string }
      const created = space({ id: `space${data.spaces.length + 1}`, name })
      data.spaces.unshift(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.get(url("/spaces/:id"), ({ params }) => {
      const found = find(data.spaces, params.id)
      return found ? HttpResponse.json(found) : missing()
    }),
    http.patch(url("/spaces/:id"), async ({ params, request }) => {
      const found = find(data.spaces, params.id)
      if (!found) return missing()
      found.name = ((await request.json()) as { name: string }).name
      return HttpResponse.json(found)
    }),
    http.delete(url("/spaces/:id"), ({ params }) => {
      data.spaces = data.spaces.filter((item) => item.id !== params.id)
      return noContent()
    }),

    http.get(url("/spaces/:id/documents"), () =>
      HttpResponse.json(data.documents)
    ),
    http.post(url("/spaces/:id/documents"), async ({ request }) => {
      const file = (await request.formData()).get("file") as File
      const created = document({
        filename: file.name,
        status: "pending",
        summary: null,
      })
      data.documents.push(created)
      return HttpResponse.json(created, { status: 202 })
    }),
    http.get(url("/documents/:id"), ({ params }) => {
      const found = find(data.documents, params.id)
      return found ? HttpResponse.json(found) : missing()
    }),
    http.get(url("/documents/:id/passages"), ({ request }) => {
      const wanted = new URL(request.url).searchParams.getAll("position")
      return HttpResponse.json(
        data.passages.filter(({ position }) =>
          wanted.includes(String(position))
        )
      )
    }),
    http.delete(url("/documents/:id"), ({ params }) => {
      data.documents = data.documents.filter((item) => item.id !== params.id)
      return noContent()
    }),

    http.get(url("/spaces/:id/sessions"), () =>
      HttpResponse.json(data.sessions)
    ),
    http.post(url("/spaces/:id/sessions"), () => {
      const created = session({
        id: `s${data.sessions.length + 1}`,
        title: null,
      })
      data.sessions.unshift(created)
      return HttpResponse.json(created, { status: 201 })
    }),
    http.get(url("/sessions/:id"), ({ params }) => {
      const found = find(data.sessions, params.id)
      return found ? HttpResponse.json(found) : missing()
    }),
    http.patch(url("/sessions/:id"), async ({ params, request }) => {
      const found = find(data.sessions, params.id)
      if (!found) return missing()
      found.title = ((await request.json()) as { title: string }).title
      return HttpResponse.json(found)
    }),
    http.delete(url("/sessions/:id"), ({ params }) => {
      data.sessions = data.sessions.filter((item) => item.id !== params.id)
      return noContent()
    }),
    http.get(url("/sessions/:id/messages"), ({ request }) => {
      const before = new URL(request.url).searchParams.get("before")
      const older = data.messages.filter(
        (m) => before === null || m.position < Number(before)
      )
      return HttpResponse.json(older.slice(-50))
    }),
    http.get(url("/models"), () =>
      HttpResponse.json({
        default: "ollama:gemma4:e4b",
        providers: [
          {
            id: "ollama",
            label: "On this computer",
            available: true,
            models: [
              { id: "ollama:gemma4:e4b", label: "gemma4:e4b" },
              { id: "ollama:qwen", label: "qwen" },
            ],
          },
          { id: "google", label: "Google", available: false, models: [] },
        ],
      })
    )
  )
  return data
}

type BackendData = {
  signedIn: boolean
  spaces: SpaceRead[]
  documents: DocumentRead[]
  sessions: StudySessionRead[]
  messages: MessageRead[]
  passages: PassageRead[]
}
