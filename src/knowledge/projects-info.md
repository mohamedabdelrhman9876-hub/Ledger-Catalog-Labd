# Project Knowledge

## Marquee Integration Lab

**Creator:** Mohamed Abdelrhman

### Architecture

- Frontend: React, JavaScript, CSS, and Vite.
- Backend: Node.js and Express in the same project.
- Frontend-to-backend requests: `POST /api/chat` and `POST /api/show-info`.
- AI integration: the backend uses the Anthropic SDK to call the Anthropic Claude API. API credentials are loaded from server-side environment variables and are not sent to the browser.
- Catalog source: the React app requests TV show data from the TVMaze API. TVMaze provides catalog data; Anthropic Claude provides AI-generated responses. These are separate APIs.

### Implemented Features

- Loads the first page of TVMaze shows and maps up to 100 records into the catalog.
- Shows a static sample preview while live data is unavailable.
- Displays 10 catalog rows per page.
- Displays genre counts and filters the catalog by genre.
- Opens movie and TV show details with poster, metadata, and summary.
- Provides a chat that sends conversation history and the current catalog snapshot to the local backend.
- Provides show-specific Claude questions and a general overview when the question is left blank.
- Adds movies or TV shows with validated metadata and persists user-added catalog items in browser localStorage.
- Claude can make catalog-based suggestions using the supplied snapshot; this is conversational behavior, not a separate recommendation engine.

### Incomplete Features

- Name and rating sort controls are visible, but the current sorting hook does not sort the catalog.
- The edit-show form is visible, but its submit handler does not update catalog data.

Do not describe incomplete features as working.

### Separate Project Note

A Todo App was listed in earlier profile notes, but its source is not part of this repository. Do not describe it as a Marquee feature or claim its implementation has been verified here.
