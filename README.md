# AI Avatar Tutor: web app

Create a space, add documents or recordings, and study them with a tutor that uses only those files.
The [backend](https://github.com/anuragdass/AI-avatar-tutor) lives in its own repository.

Built with React, Redux Toolkit (RTK Query), React Router, Tailwind CSS and shadcn/ui.

## Run

Start the backend first, at `http://localhost:8000` and with `DEBUG=true`. Its README explains how to
use local models, which cost nothing. Then, with Node 24:

```sh
npm install
npm run dev        # http://localhost:5173
```

Use exactly this address: the backend refuses others. Set `BACKEND_URL` if the backend runs elsewhere.

## Talk with the tutor

Press **Talk** in a session and speak. The tutor answers aloud, and stops when you interrupt. It costs
nothing with `TRANSCRIPTION_MODEL=tinyasr` in the backend:

1. [Silero VAD](https://github.com/ricky0123/vad), in the browser, notices when you start and stop
   speaking.
2. The backend turns the recording into text, which is then sent like a typed message.
3. The backend turns each sentence of the answer into speech, and the page plays it.

Browsers allow the microphone only over HTTPS or on `localhost`. The tutor does not answer its own
voice: the browser removes it from the microphone, and words that the tutor has just said are ignored.
When the microphone still hears it, the tutor stops listening while it speaks, and the Interrupt button
remains.

## Check

```sh
npm test               # the whole app against a stand-in for the backend
npm run typecheck
npm run lint
npm run test:e2e       # full visits in Chrome, one by voice, with the real backend running
```

## How it is organized

| Folder               | What is in it                                                   |
| -------------------- | --------------------------------------------------------------- |
| `src/app`            | The store, the routes and the page frame                        |
| `src/api`            | All requests. `generated.ts` comes from the backend's schema    |
| `src/features`       | One folder each for accounts, spaces, sessions, voice and so on |
| `src/components/app` | Pieces that several features share                              |
| `src/components/ui`  | shadcn/ui components                                            |

After the backend's API changes, run `npm run api:update` while it is running. TypeScript then shows
what no longer fits.

## Build

`npm run build` writes static files to `dist`. Set `VITE_API_URL` to the backend's address while
building, and let the server answer unknown paths with `index.html`. The app and the backend must
share a parent domain, or browsers do not send the sign-in cookie.
