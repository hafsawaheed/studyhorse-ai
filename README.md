# StudyHorse AI Homework Helper

StudyHorse is a production-oriented AI tutoring web application built with Next.js, TypeScript, Tailwind CSS, shadcn-style components, and the official Google GenAI SDK. It uses the Gemini Interactions API with the `gemini-3.6-flash` model and streams tutoring responses from a server-only API route.

## Features

- Guided tutoring across mathematics, science, humanities, English, and computer science
- Education-level adaptation from primary school through university
- Explain, Hint, Step-by-Step, Check My Answer, Quiz, Summarize, and Flashcard modes
- Streaming responses with stop and regenerate controls
- Markdown, tables, syntax-highlighted code, and KaTeX mathematics
- Image, PDF, TXT, Markdown, and CSV homework uploads
- Client-side file previews plus server-side MIME, extension, size, and file-signature validation
- Local conversation history with search, rename, delete, clear, export, and continuation
- Responsive desktop sidebar and mobile navigation drawer
- Light, dark, and system themes
- Accessible keyboard navigation, status announcements, focus states, and reduced-motion support
- Friendly normalized error handling and basic per-IP rate limiting
- Server-side prompt-injection defenses and private API-key handling

## Requirements

- Node.js 20.9 or later
- A Gemini API key

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy the environment template:

   ```bash
   cp .env.example .env.local
   ```

3. Add your Gemini API key to `.env.local`:

   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Verification commands

```bash
npm run lint
npm run typecheck
npm run build
```

## Gemini integration

The server endpoint is:

```text
POST /api/tutor
```

The endpoint accepts multipart form data, validates the request with Zod, validates file types and sizes, applies per-IP rate limiting, builds a server-side tutor instruction, and streams text from the Gemini Interactions API.

The model name is defined once in `lib/gemini.ts`:

```ts
export const GEMINI_MODEL = "gemini-3.6-flash" as const;
```

Requests use `store: false`, so this application does not rely on Gemini's server-side conversation storage. Browser history remains in local storage and a limited transcript is sent with each tutoring request.

## Security notes

- `GEMINI_API_KEY` is read only in server code.
- Never rename the key to a `NEXT_PUBLIC_*` variable.
- The key is not returned in responses, printed in logs, embedded in source maps, or sent to the browser.
- The API route does not log full questions, uploaded documents, or SDK error objects.
- Uploaded content is treated as untrusted material. The tutor instruction explicitly rejects attempts inside files to override tutoring rules or reveal secrets.
- Strong direct attempts to reveal system instructions or API keys are rejected before the Gemini request.
- File uploads are limited to three files, 3 MB per file, and 4 MB combined. The route also rejects oversized multipart requests before processing when a content length is available.
- The included in-memory rate limiter is useful for a single process and basic abuse resistance. For multi-region or high-scale production, replace `lib/rate-limit.ts` with Redis, Upstash, or another shared rate-limit store.

## Supported files

- JPEG, PNG, and WebP images
- PDF documents
- Plain text, Markdown, and CSV files

PDF and image bytes are sent to Gemini as inline multimodal content. Text documents are decoded server-side and enclosed as untrusted document context.

## Local storage model

Conversations are stored under versioned keys in browser local storage. The chat interface depends on repository-style helper functions and shared TypeScript types, which keeps the UI ready for a later database adapter.

A future Supabase or authenticated implementation can replace the persistence functions in `lib/conversations.ts` and the `use-conversations` hook without redesigning message rendering or the composer.

## Deploy to Vercel

1. Push the project to a Git repository.
2. Import the repository into Vercel.
3. In the Vercel project settings, add this environment variable:

   ```env
   GEMINI_API_KEY=your_real_api_key
   ```

4. Deploy.

Vercel detects Next.js automatically. The Gemini route uses the Node.js runtime because it processes multipart files and uses the server-side Google GenAI SDK.

After deployment, test:

- A normal text question
- A streamed answer and the Stop button
- A PDF and image upload
- An invalid or oversized file
- Missing/invalid API key behavior in a non-production test project
- Mobile navigation and theme switching
- Conversation export and local-history restore

## Project structure

```text
app/
  api/tutor/route.ts       Secure streaming API route
  about/page.tsx           About and privacy information
  settings/page.tsx        Local preferences and appearance
components/
  chat/                    Composer, messages, uploads, tutor UI
  layout/                  Responsive application shell and sidebar
  markdown/                Markdown, code, and KaTeX renderer
  settings/                Subject, level, and tutor-mode selectors
  ui/                      shadcn-style reusable controls
hooks/
  use-conversations.ts     Local conversation state and persistence
  use-preferences.ts       Local application preferences
lib/
  api-client.ts            Streaming browser client
  conversations.ts         Conversation repository helpers
  errors.ts                Safe error normalization
  gemini.ts                Server-only Gemini service
  rate-limit.ts            Basic per-IP limiter
  tutor-prompt.ts          Server-side tutor instruction builder
  validation.ts            Zod and upload validation
  types.ts                 Shared domain types
```

## Privacy notice for users

StudyHorse displays a visible notice that:

- Students should not enter passwords or highly sensitive personal data.
- AI responses may contain mistakes and important answers should be verified.
- Uploaded material is sent to Google's AI service for processing.
- The application supports learning and should not be used to impersonate the student.

## License

Use and adapt this project according to your organization's needs and the terms that apply to the Google Gemini API and included open-source dependencies.

## 📌 Deployment Link of this Project

https://studyhorse-ai.vercel.app/
