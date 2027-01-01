# AI Avatar Tutor: web app

[![CI](https://github.com/anuragdass/AI-avatar-tutor-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/anuragdass/AI-avatar-tutor-frontend/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-149ECA)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-RTK_Query-764ABC)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8)

Add lecture notes, slides or recordings, and talk them through with a tutor that knows only your files. It
answers aloud, can be interrupted, and shows the passage behind each answer.

![A voice session: the tutor speaks and its words light up](docs/images/voice.png)

## What it does

### Each answer shows its source

Click a source to read the exact passages that the tutor used, then open the file at that page. Recordings
play from that moment.

| Ask                                                 | Check                                                     |
| --------------------------------------------------- | --------------------------------------------------------- |
| ![A session with cited pages](docs/images/chat.png) | ![The passage behind an answer](docs/images/citation.png) |

### A space for each subject

A space holds files and any number of sessions. Each session keeps its history, so the tutor remembers where
you stopped. Documents, slides, audio and video are supported.

| Light                                           | Dark                                                       |
| ----------------------------------------------- | ---------------------------------------------------------- |
| ![A space in light mode](docs/images/space.png) | ![The same space in dark mode](docs/images/space-dark.png) |

### Choose your model

The model picker offers what the backend is set up for: OpenAI, Anthropic, Google, or local models with
[Ollama](https://ollama.com). You can change it in the middle of a conversation. All screenshots here were
made with local models, without any API key.

## The backend

The [backend](https://github.com/anuragdass/AI-avatar-tutor) is a FastAPI and LangChain service:

```mermaid
flowchart LR
    web["This web app"] -- "REST and<br/>streamed events" --> api["FastAPI"]
    api --> search["Hybrid search<br/>pgvector + BM25"]
    search --> llm["Chosen model<br/>OpenAI, Anthropic,<br/>Google, Ollama"]
    llm -- "answer and sources" --> web
    api --> jobs["Celery workers<br/>read files, write down<br/>recordings, summarize"]
```

Its README explains
[how the retrieval works](https://github.com/anuragdass/AI-avatar-tutor#how-rag-works) and
[how providers are exchanged](https://github.com/anuragdass/AI-avatar-tutor#providers).

## How a voice session works

1. [Silero VAD](https://github.com/ricky0123/vad), in the browser, notices when you start and stop
   speaking.
2. The backend turns the recording into text, which is then sent like a typed message.
3. The reply streams in. Each sentence becomes speech as soon as it is complete, so the voice starts before
   the answer is finished.
4. When you interrupt, the voice and the model stop. The tutor remembers only the words you heard.

**The tutor does not answer its own voice.** The voice plays inside the page, so the browser can remove it from
the microphone. Words that the tutor has just said are ignored. If the microphone still hears it, the tutor
stops listening while it speaks, and the Interrupt button remains. A test in Chrome feeds all of the voice
straight back into the microphone to prove it.

Browsers allow the microphone only over HTTPS or on `localhost`.

## Run

Start the [backend](https://github.com/anuragdass/AI-avatar-tutor#run) first, at `http://localhost:8000` and
with `DEBUG=true`. Then, with Node 24:

```sh
npm install
npm run dev        # http://localhost:5173
```

Use exactly this address: the backend refuses others. Set `BACKEND_URL` if the backend runs elsewhere.

## How it is built

- **Typed from end to end:** the API client is generated from the backend's schema. After the API changes, run
  `npm run api:update` while it is running, and TypeScript shows what no longer fits.
- **One place for server data:** RTK Query loads and refreshes it. A Redux slice holds the reply that is
  arriving, which goes on when you open another page.
- **Accessible:** automated checks with axe on the main screens, in light and dark, plus keyboard use, screen
  reader labels and reduced motion.

| Folder               | What is in it                                                   |
| -------------------- | --------------------------------------------------------------- |
| `src/app`            | The store, the routes and the page frame                        |
| `src/api`            | All requests. `generated.ts` comes from the backend's schema    |
| `src/features`       | One folder each for accounts, spaces, sessions, voice and so on |
| `src/components/app` | Pieces that several features share                              |
| `src/components/ui`  | shadcn/ui components                                            |

## Check

```sh
npm test               # about 150 tests: the whole app against a stand-in for the backend
npm run typecheck
npm run lint
npm run test:e2e       # full visits in Chrome, two by voice, with the real backend running
```

## Build

`npm run build` writes static files to `dist`. Set `VITE_API_URL` to the backend's address while
building, and let the server answer unknown paths with `index.html`. The app and the backend must
share a parent domain, or browsers do not send the sign-in cookie.
