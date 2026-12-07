import { createServer } from "node:http";
import {
  AIProviderNotConfiguredError,
  generateAssistantReply,
} from "./aiService.js";
import { loadKnowledgeBase } from "./knowledge.js";

const HOST = "127.0.0.1";
const PORT = 3001;
const CHAT_ROUTE = "/api/chat";
const MAX_BODY_BYTES = 256 * 1024;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_MESSAGES = 50;
const MAX_CATALOG_ITEMS = 100;
const MAX_SUMMARY_LENGTH = 10000;

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, data, extraHeaders = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...extraHeaders,
  });
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  const chunks = [];
  let byteLength = 0;
  let tooLarge = false;

  for await (const chunk of request) {
    byteLength += chunk.length;

    if (byteLength > MAX_BODY_BYTES) {
      tooLarge = true;
      chunks.length = 0;
    } else if (!tooLarge) {
      chunks.push(chunk);
    }
  }

  if (tooLarge) {
    throw new RequestError(413, "Request body is too large.");
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError(400, "Request body must be valid JSON.");
  }
}

function validateMessages(messages) {
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES
  ) {
    throw new RequestError(
      400,
      `Send between 1 and ${MAX_MESSAGES} conversation messages.`
    );
  }

  const validatedMessages = messages.map((message) => {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      throw new RequestError(400, "Each conversation message must be an object.");
    }

    if (message.role !== "user" && message.role !== "assistant") {
      throw new RequestError(400, "Message role must be user or assistant.");
    }

    if (
      typeof message.content !== "string" ||
      !message.content.trim() ||
      message.content.trim().length > MAX_MESSAGE_LENGTH
    ) {
      throw new RequestError(
        400,
        `Each message must contain 1 to ${MAX_MESSAGE_LENGTH} characters.`
      );
    }

    return { role: message.role, content: message.content.trim() };
  });

  if (validatedMessages.at(-1).role !== "user") {
    throw new RequestError(400, "The latest conversation message must be from the user.");
  }

  return validatedMessages;
}

function validateCatalog(catalog) {
  if (!Array.isArray(catalog) || catalog.length > MAX_CATALOG_ITEMS) {
    throw new RequestError(
      400,
      `Catalog must contain no more than ${MAX_CATALOG_ITEMS} shows.`
    );
  }

  return catalog.map((show) => {
    if (!show || typeof show !== "object" || Array.isArray(show)) {
      throw new RequestError(400, "Each catalog item must be an object.");
    }

    const validId =
      (typeof show.id === "number" && Number.isFinite(show.id)) ||
      (typeof show.id === "string" && show.id.length > 0 && show.id.length <= 100);
    const validOptionalFields = ["runtime", "status", "language"].every(
      (field) =>
        show[field] === undefined ||
        (typeof show[field] === "string" && show[field].length <= 100)
    );

    if (
      !validId ||
      typeof show.title !== "string" ||
      !show.title.trim() ||
      show.title.length > 200 ||
      typeof show.year !== "string" ||
      show.year.length > 32 ||
      !Array.isArray(show.genres) ||
      show.genres.length > 20 ||
      !show.genres.every(
        (genre) => typeof genre === "string" && genre.length <= 80
      ) ||
      (show.rating !== null &&
        (typeof show.rating !== "number" || !Number.isFinite(show.rating))) ||
      typeof show.summary !== "string" ||
      show.summary.length > MAX_SUMMARY_LENGTH ||
      !validOptionalFields
    ) {
      throw new RequestError(400, "Catalog contains an invalid show record.");
    }

    return {
      id: show.id,
      title: show.title.trim(),
      year: show.year,
      genres: show.genres,
      rating: show.rating,
      summary: show.summary,
      runtime: typeof show.runtime === "string" ? show.runtime : "",
      status: typeof show.status === "string" ? show.status : "",
      language: typeof show.language === "string" ? show.language : "",
    };
  });
}

async function handleRequest(request, response, knowledgeBase) {
  const pathname = new URL(request.url ?? "/", `http://${HOST}`).pathname;

  if (pathname !== CHAT_ROUTE) {
    sendJson(response, 404, { error: "Not found." });
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 405, { error: "Method not allowed." }, { Allow: "POST" });
    return;
  }

  const contentType = (request.headers["content-type"] ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (contentType !== "application/json") {
    sendJson(response, 415, { error: "Content-Type must be application/json." });
    return;
  }

  const body = await readJsonBody(request);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new RequestError(400, "Request body must be a JSON object.");
  }

  const messages = validateMessages(body.messages);
  const catalog = validateCatalog(body.catalog ?? []);
  const reply = await generateAssistantReply({
    messages,
    catalog,
    knowledgeBase,
  });

  sendJson(response, 200, { reply });
}

async function startServer() {
  const knowledgeBase = await loadKnowledgeBase();
  const server = createServer((request, response) => {
    handleRequest(request, response, knowledgeBase).catch((error) => {
      if (response.destroyed) return;

      if (error instanceof RequestError) {
        sendJson(response, error.status, { error: error.message });
        return;
      }

      if (error instanceof AIProviderNotConfiguredError) {
        sendJson(response, 503, { error: error.message });
        return;
      }

      console.error("Unhandled chat API error:", error);
      sendJson(response, 500, { error: "Internal server error." });
    });
  });

  server.requestTimeout = 30_000;
  server.listen(PORT, HOST, () => {
    console.log(`Chat backend listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Chat backend could not start:", error);
  process.exitCode = 1;
});
