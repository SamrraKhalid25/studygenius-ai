# StudyGenius AI

Premium AI-powered study assistant built with React + Vite + TypeScript, Tailwind CSS, Framer Motion, Firebase, PDF.js, Recharts, and a secure Node/Express AI proxy.

## Architecture

- `src/` — React SPA (UI, pages, services, Firebase helpers)
- `server/` — Express API that verifies Firebase ID tokens and calls the AI provider (API key never exposed in frontend)
- `firebase/` — Firestore and Storage security rules (all user-owned data is user-scoped)
- **Option B storage mode (default):** PDF blobs are saved in browser IndexedDB for preview; extracted text is saved in Firestore for AI. Firebase Storage is not required (no Blaze plan needed).

## Features

- Email/password + Google auth, password reset, protected routes
- Dashboard with real stats, weekly chart, daily goal progress, recents, quick actions
- PDF workspace: drag & drop upload, library, search, delete, PDF.js reader
- AI summaries (short, detailed, chapter-wise, concepts, key points, definitions) with copy/export
- AI quizzes: difficulty/count, interactive play, timer, score, explanations, history
- AI flashcards: generated decks, flip cards, known/review status, revision mode
- AI chat: document-scoped, source-aware answers, conversation history, suggestions
- Analytics: study time, quiz performance, goals, streaks, activity type charts
- Profile settings, avatar upload, password change, logout

## 1. Install

```powershell
cd "C:\Users\Hp\Documents\Default Project"
npm install
cd server
npm install
cd ..
```

## 2. Firebase setup (Spark plan is enough)

1. Create a Firebase project and a Web App.
2. Enable **Authentication → Email/Password** and **Google**.
3. Create a **Firestore Database** (test mode for initial development, then deploy `firebase/firestore.rules`).
4. Copy `.env.example` to `.env` and fill the Firebase web config values.
5. Restart the dev server after changing `.env`.

Optionally deploy rules with Firebase CLI:
```powershell
firebase deploy --only firestore:rules
```
Storage rules file is included for projects that choose to enable Firebase Storage later.

## 3. AI server setup

1. Copy `server/.env.example` to `server/.env`.
2. Add Firebase Admin credentials (service account JSON, or set `GOOGLE_APPLICATION_CREDENTIALS`) so the server can verify Firebase ID tokens.
3. Add an OpenAI-compatible key: `AI_API_KEY`, optionally `AI_BASE_URL` and `AI_MODEL`.
   - Works with OpenAI, OpenRouter, Groq, or a compatible endpoint that supports `POST /chat/completions` and JSON responses.
4. Start the API:

```powershell
cd server
npm run dev
```

The frontend proxies `/api` to `http://localhost:5001` in development (`vite.config.ts`).

## 4. Run the app

```powershell
npm run dev
```

Open <http://localhost:5173>.

## 5. Production checks

```powershell
npm run build
cd server && npm run build && npm start
```

## 6. Going live (public deployment)

Frontend and backend are deployed separately. Free tiers work without a Blaze plan.

**A. Push to GitHub** — `.env`, `server/.env`, and `serviceAccount.json` are gitignored, so secrets stay out of the repo.

**B. Backend on Render** (https://render.com → New → Web Service)
- Root directory: `server`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment variables: `CLIENT_ORIGIN` (= your frontend URL, comma-separated origins allowed), `FIREBASE_PROJECT_ID`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`
- Firebase Admin credentials on Render: add `serviceAccount.json` as a **Secret File**, or set `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` env vars (or `GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json` with the Secret File)
- Note the URL, e.g. `https://studygenius-api.onrender.com`

**C. Frontend** — pick one:
- **Firebase Hosting** (Spark plan, free):
  ```powershell
  npm install -g firebase-tools
  firebase login
  firebase use studygenius-ai-188d3
  # set VITE_API_BASE_URL=https://<your-render-url> in .env
  npm run build
  firebase deploy --only firestore:rules,hosting
  ```
- **Vercel** (https://vercel.com): import the repo, set env vars `VITE_FIREBASE_*` and `VITE_API_BASE_URL`, deploy (`vercel.json` is included).

**D. Firebase Console**
- Authentication → Settings → **Authorized domains** → add your live domain.
- Deploy Firestore rules (included in the Firebase Hosting command above).

**E. Important**
- `VITE_API_BASE_URL` must point to the live backend (dev proxy only works locally).
- `CLIENT_ORIGIN` on the backend must exactly match the live frontend URL (CORS).
- Option B stores PDF blobs in each user's browser IndexedDB; extracted text lives in Firestore, so AI features work on any device but PDF preview works only on the browser where the file was uploaded.

## Security notes

- Frontend only contains public Firebase web config (`VITE_FIREBASE_*`).
- AI keys are read only by the backend from `server/.env`.
- Every AI request requires a valid Firebase ID token.
- Firestore rules allow only the owning user to read/write their records.
- PDF blobs stay in the browser (IndexedDB) in the default Option B mode.

## Notes / limitations

- Scanned/image-only PDFs may not have extractable text; AI tools require text-based PDFs.
- PDF preview in Option B works on the browser/device where the file was uploaded.
- If you later enable Firebase Storage (Blaze plan), the service layer can be extended to persist original files across devices.
