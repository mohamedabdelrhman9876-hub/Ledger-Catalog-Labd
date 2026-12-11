# Marquee Integration Lab

## Run the app with Claude

Requirements: Node.js 18 or newer and an Anthropic API key.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file and add your key there:

   ```bash
   cp -n .env.example .env
   ```

   Replace the placeholder value for `ANTHROPIC_API_KEY` in `.env`. Set
   `ANTHROPIC_MODEL`, `APP_NAME`, `APP_CREATOR`, and `APP_DESCRIPTION` to
   customize the model and server-generated system prompt. In local development,
   Vite proxies `/api` to Express; in production, the frontend calls the same
   domain's `/api` function. Keep this file local; it is ignored by Git. Never
   put the Anthropic key in React code or any `VITE_` variable. If Anthropic
   reports that the key is not scoped to a workspace, set
   `ANTHROPIC_WORKSPACE_ID` to a workspace ID you have access to, or use a
   workspace-scoped API key.

3. Start the backend and Vite together:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:5175](http://localhost:5175), open **Ask AI**, and
   send a message. The backend calls Claude and returns its response through
   the Vite `/api` proxy. API requests may incur usage charges.

   - `POST /api/chat` accepts `{ "messagesHistory": [...], "catalogData": [...] }`.
   - `POST /api/show-info` accepts `{ "show": {...}, "userQuestion": "..." }`;
     `userQuestion` is optional.
   - Successful responses have the shape `{ "text": "..." }`.

## Verify the integration

Build the frontend:

```bash
npm run build
```

With both servers running and `.env` configured, send a real test message
through the local proxy:

```bash
curl -sS -X POST http://localhost:5175/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"messagesHistory":[{"role":"user","content":"Reply with the single word READY."}],"catalogData":[]}'
```

The JSON response should contain Claude's `text`. In the browser, close and
reopen the chat to confirm its messages remain; **Clear Chat** resets them.
Provider and configuration errors appear in the chat without exposing the API
key.

## Deploy to Vercel

Import the project into Vercel with the Vite framework preset, the project root
as the root directory, `npm run build` as the build command, and `dist` as the
output directory. Vercel deploys `api/[...route].js` as one Node.js Function
that exports the existing Express app and handles `/api/chat` and
`/api/show-info`. No external API base URL or separate backend service is
required.

Add these environment variables in Vercel Project Settings:

- `ANTHROPIC_API_KEY` (required; server-side secret)
- `ANTHROPIC_WORKSPACE_ID` (optional; only if required by the key)
- `ANTHROPIC_MODEL` (optional; defaults to the model configured in the backend)

Do not add Anthropic credentials as `VITE_` variables. Vercel's domain serves
the frontend and API on the same origin. For local development, `npm run dev`
continues to start Express and Vite with the existing `/api` proxy.
