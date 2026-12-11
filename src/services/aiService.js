const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "");

async function postForText(path, body) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error(
      response.ok
        ? "The AI server returned an invalid response."
        : `The AI backend returned an unexpected response (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.error === "string"
        ? payload.error
        : `AI request failed with status ${response.status}.`
    );
  }

  if (typeof payload?.text !== "string" || !payload.text.trim()) {
    throw new Error("The AI server response did not contain text.");
  }

  return payload.text;
}

export async function askClaudeChat({ messagesHistory, catalogData }) {
  if (!Array.isArray(messagesHistory) || messagesHistory.length === 0) {
    throw new Error("A conversation message is required.");
  }

  if (!Array.isArray(catalogData)) {
    throw new Error("The current show catalog is not available.");
  }

  return postForText("/api/chat", { messagesHistory, catalogData });
}

export async function askClaudeAboutShow({ show, userQuestion }) {
  if (!show || typeof show !== "object" || Array.isArray(show)) {
    throw new Error("A catalog item is required.");
  }

  return postForText("/api/show-info", { show, userQuestion });
}
