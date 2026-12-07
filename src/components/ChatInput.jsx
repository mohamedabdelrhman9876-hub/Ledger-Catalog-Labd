import { useState } from "react";

export function ChatInput({ onSend, isLoading }) {
  const [draft, setDraft] = useState("");

  function submitMessage(event) {
    event.preventDefault();
    const message = draft.trim();

    if (!message || isLoading) return;

    onSend(message);
    setDraft("");
  }

  return (
    <form className="chat-compose" onSubmit={submitMessage}>
      <label className="chat-sr-only" htmlFor="chat-message">
        Your message
      </label>
      <textarea
        id="chat-message"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Type your question..."
        rows={2}
        disabled={isLoading}
      />
      <button
        className="primary chat-send"
        type="submit"
        disabled={isLoading || !draft.trim()}
      >
        Send
      </button>
      <p className="chat-input-hint">
        AI replies will be available after the teacher's API is connected.
      </p>
    </form>
  );
}
