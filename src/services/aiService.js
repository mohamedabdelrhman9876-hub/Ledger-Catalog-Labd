export async function requestAssistantResponse({ messages, catalog }) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("A conversation message is required.");
  }

  if (!Array.isArray(catalog)) {
    throw new Error("The current show catalog is not available.");
  }

  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages, catalog }),
  });

  let payload;

  try {
    payload = await response.json();
  } catch {
    throw new Error("The chat server returned an invalid response.");
  }

  if (!response.ok) {
    throw new Error(
      typeof payload?.error === "string"
        ? payload.error
        : `Chat request failed with status ${response.status}.`
    );
  }

  if (typeof payload?.reply !== "string" || !payload.reply.trim()) {
    throw new Error("The chat server response did not contain a reply.");
  }

  return payload.reply;
}
