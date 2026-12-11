import { useEffect, useRef, useState } from "react";

export function ChatInput({ onSend, isLoading }) {
  const [draft, setDraft] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!isLoading) textareaRef.current?.focus();
  }, [isLoading]);

  function submitMessage(event) {
    event.preventDefault();
    const message = draft.trim();

    if (!message || isLoading) return;

    onSend(message);
    setDraft("");
    textareaRef.current?.focus();
  }

  function handleKeyDown(event) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form className="chat-compose" onSubmit={submitMessage}>
      <label className="chat-sr-only" htmlFor="chat-message">
        Your message
      </label>
      <textarea
        ref={textareaRef}
        id="chat-message"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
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
        Ask Claude about the catalog or another topic.
      </p>
    </form>
  );
}
