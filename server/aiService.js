import Anthropic, { APIConnectionError, APIError } from "@anthropic-ai/sdk";

const MAX_OUTPUT_TOKENS = 1024;
const PROJECT_ARCHITECTURE_CONTEXT = [
  "Project architecture and verified feature status (describe these accurately when asked):",
  "- Marquee Integration Lab was created by Mohamed Abdelrhman.",
  "- The frontend uses React, JavaScript, CSS, and Vite.",
  "- The backend is Node.js and Express in this same project; do not claim the app has no backend.",
  "- The frontend calls the local backend with POST /api/chat and POST /api/show-info. In Vite development, /api is proxied to Express on port 5000.",
  "- The backend uses the Anthropic SDK to call the Anthropic Claude API. API credentials are read server-side from environment variables and are not available to the browser.",
  "- The React app fetches live show data from TVMaze API (GET /shows?page=0) and maps up to 100 records. Users can also add movies and TV shows; those custom entries are saved in browser localStorage. TVMaze supplies live show data; it is separate from Anthropic Claude, which generates AI responses.",
  "- Implemented catalog features include a static preview while live data is unavailable, 10-item pagination, genre counts and filtering, movie/show details, and Claude Q&A/overview.",
  "- Name and rating sort controls are present, but the current sorting hook does not sort. The edit-show form is present, but its submit handler does not update the catalog. Do not claim editing works.",
  "- Chat uses the supplied catalog snapshot for show questions and can offer catalog-based suggestions; there is no separate recommendation engine.",
  "- Do not invent show details, API keys, workspace IDs, or configuration values.",
].join("\n");
const MULTILINGUAL_RESPONSE_INSTRUCTIONS = [
  "Multilingual response policy:",
  "- Detect the language of the latest user-authored message in the current request and answer in that language. Support Arabic, English, French, and other languages whenever possible; never require or force English.",
  "- For /api/chat, use the newest message with role user in messages history as the language signal. Switch immediately when that message changes language; do not follow the language of older turns or assistant messages.",
  "- For /api/show-info, use a non-empty userQuestion as the language signal. If userQuestion is empty, ignore the server-generated English overview request and use show.language when available, otherwise infer the language from the show summary. If neither provides a reliable signal, ask which language the user prefers rather than assume English.",
  "- Apply this policy to greetings, show questions, recommendations, summaries, genre questions, follow-ups, project and creator information, and AI-generated fallback responses.",
  "- Use natural, grammatically correct phrasing and a friendly, professional tone. For Arabic, write fluent natural Arabic. Keep technical terms in English when useful, explain them in the response language, and avoid unnecessary language mixing.",
].join("\n");

export class AIProviderNotConfiguredError extends Error {
  constructor() {
    super(
      "Claude is not configured. Add ANTHROPIC_API_KEY to the backend .env file and restart the server."
    );
    this.name = "AIProviderNotConfiguredError";
  }
}

export class AIProviderRequestError extends Error {
  constructor(cause, apiKey) {
    const details = classifyProviderError(cause, apiKey);
    super(details.message, { cause });
    this.name = "AIProviderRequestError";
    this.status = details.status;
    this.code = details.code;
    this.safeLogDetails = details.safeLogDetails;
  }
}

function classifyProviderError(error, apiKey) {
  const providerError = error instanceof APIError ? error : null;
  const providerStatus = providerError?.status;
  const providerType = providerError?.type ?? null;
  const providerCode = providerError?.errorCode ?? null;
  const rawMessage =
    providerError?.apiMessage ??
    (error instanceof Error ? error.message : "Unknown provider error.");
  const providerMessage = String(rawMessage)
    .split(apiKey)
    .join("[REDACTED]")
    .replace(/\s+/g, " ")
    .slice(0, 500);
  const errorDescription =
    `${providerType ?? ""} ${providerCode ?? ""} ${providerMessage}`.toLowerCase();

  let category = "provider_error";
  let status = 502;
  let code = "anthropic_request_failed";
  let message =
    "Anthropic could not complete the request. Check the server configuration and try again.";

  if (
    error instanceof APIConnectionError ||
    (typeof error?.code === "string" &&
      /^E(CONN|HOST|NET|PIPE|TIMEDOUT|AI_AGAIN)/.test(error.code))
  ) {
    category = "network_error";
    code = "anthropic_network_error";
    message = "The server could not connect to Anthropic. Try again shortly.";
  } else if (providerStatus === 401 || providerType === "authentication_error") {
    category = "authentication_error";
    code = "anthropic_authentication_failed";
    message =
      "Anthropic rejected the server API key. Check ANTHROPIC_API_KEY in the backend environment.";
  } else if (
    errorDescription.includes("not scoped to a workspace") ||
    errorDescription.includes("anthropic-workspace-id")
  ) {
    category = "workspace_required";
    code = "anthropic_workspace_id_required";
    message =
      "This Anthropic API key requires a workspace ID. Set ANTHROPIC_WORKSPACE_ID in the backend .env, or use a workspace-scoped key.";
  } else if (
    providerStatus === 402 ||
    providerType === "billing_error" ||
    /insufficient.{0,20}credit|credit.{0,20}(balance|limit)|spend_limit|billing|payment required/.test(
      errorDescription
    )
  ) {
    category = "insufficient_credits";
    status = 402;
    code = "anthropic_insufficient_credits";
    message =
      "The Anthropic account has insufficient credits or has reached a spending limit.";
  } else if (providerStatus === 429 || providerType === "rate_limit_error") {
    category = "rate_limit";
    status = 429;
    code = "anthropic_rate_limited";
    message = "Anthropic is rate limiting requests. Try again shortly.";
  } else if (
    providerStatus === 404 ||
    providerType === "not_found_error" ||
    /model_(not_found|not_available)|invalid_model/.test(errorDescription) ||
    /model.{0,40}(not found|does not exist|not available)/.test(errorDescription)
  ) {
    category = "invalid_model";
    code = "anthropic_invalid_model";
    message = "The configured Anthropic model is unavailable. Check ANTHROPIC_MODEL.";
  } else if (
    providerStatus === 403 ||
    providerType === "permission_error"
  ) {
    category = "permission_error";
    code = "anthropic_permission_denied";
    message = "The Anthropic API key does not have permission to make this request.";
  } else if (
    providerStatus === 400 ||
    providerType === "invalid_request_error"
  ) {
    category = "invalid_request";
    code = "anthropic_invalid_request";
    message =
      "Anthropic rejected the request. Check the backend request configuration.";
  }

  const networkCode =
    typeof error?.cause?.code === "string" &&
    /^[A-Z0-9_]{2,40}$/.test(error.cause.code)
      ? error.cause.code
      : typeof error?.code === "string" &&
          /^[A-Z0-9_]{2,40}$/.test(error.code)
        ? error.code
        : undefined;
  const requestId =
    typeof providerError?.requestID === "string"
      ? providerError.requestID.slice(0, 100)
      : undefined;

  return {
    status,
    code,
    message,
    safeLogDetails: {
      category,
      providerStatus: Number.isInteger(providerStatus) ? providerStatus : null,
      providerType,
      providerCode,
      providerMessage,
      requestId,
      networkCode,
    },
  };
}

export async function generateAssistantReply({ messages, systemPrompt }) {
  if (!Array.isArray(messages) || typeof systemPrompt !== "string") {
    throw new Error("AI request context is not ready.");
  }

  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();

  if (!apiKey) {
    throw new AIProviderNotConfiguredError();
  }

  const workspaceId = process.env.ANTHROPIC_WORKSPACE_ID?.trim();

  try {
    const anthropic = new Anthropic({
      apiKey,
      ...(workspaceId
        ? { defaultHeaders: { "anthropic-workspace-id": workspaceId } }
        : {}),
    });
    const response = await anthropic.messages.create({
      model: process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-5-5",
      max_tokens: MAX_OUTPUT_TOKENS,
      system: [
        systemPrompt,
        PROJECT_ARCHITECTURE_CONTEXT,
        MULTILINGUAL_RESPONSE_INSTRUCTIONS,
      ].join("\n\n"),
      messages,
    });
    const reply = response.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    if (!reply) {
      throw new Error("Claude returned no text content.");
    }

    return reply;
  } catch (error) {
    throw new AIProviderRequestError(error, apiKey);
  }
}
