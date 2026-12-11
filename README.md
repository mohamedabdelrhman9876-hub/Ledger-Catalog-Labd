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
   customize the model and server-generated system prompt. For local
   development, clear the example `VITE_API_BASE_URL` value to use the Vite
   proxy. Set
   `CORS_ALLOWED_ORIGINS` to your Netlify site origin when deploying the backend.
   Keep this file local; it is ignored by Git. Never put the Anthropic key in
   React code, Netlify settings, or any `VITE_` variable. If Anthropic reports
   that the key is not scoped to a workspace, set `ANTHROPIC_WORKSPACE_ID` to a
   workspace ID you have access to, or use a workspace-scoped API key.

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

## Deploy the backend to Render

Create a Render Web Service from this repository and use:

- **Build Command:** `npm ci --omit=dev`
- **Start Command:** `npm run start:server`

Set these backend environment variables in Render:

- `ANTHROPIC_API_KEY` (secret)
- `ANTHROPIC_WORKSPACE_ID` (optional; only if required by the key)
- `ANTHROPIC_MODEL` (optional)
- `CORS_ALLOWED_ORIGINS` (your exact Netlify site origin, such as
  `https://your-site.netlify.app`)

Set `VITE_API_BASE_URL` in Netlify to the public Render service URL, for example
`https://your-backend.onrender.com`. Trigger a new Netlify deploy after changing
this value because Vite embeds it in the frontend build. Do not configure
Anthropic credentials in Netlify. For local development, leave
`VITE_API_BASE_URL` empty; Vite continues proxying `/api` to the local Express
server on port 5000.
