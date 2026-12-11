import { useRef, useState } from "react";
import { askClaudeChat } from "../services/aiService";
import { ChatInput } from "./ChatInput";
import { ChatMessages } from "./ChatMessages";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi, I'm Claude. Ask me a question about the movie and TV show catalog or anything else I can help with.",
};

function prepareCatalogContext(catalog) {
  if (!Array.isArray(catalog)) return [];

  const prioritizedCatalog = [
    ...catalog.filter((item) => item.userAdded),
    ...catalog.filter((item) => !item.userAdded),
  ].slice(0, 100);

  return prioritizedCatalog.map(
    ({ id, type, title, year, genres, rating, summary, runtime, status, language }) => ({
      id,
      type: type || "show",
      title,
      year,
      genres,
      rating,
      summary,
      runtime,
      status,
      language,
    })
  );
}

export function ChatSection({ catalog }) {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const requestIdRef = useRef(0);
  const messageIdRef = useRef(0);
  const isSendingRef = useRef(false);

  async function sendMessage(content) {
    const messageContent = content.trim();

    if (!messageContent || isSendingRef.current) return;

    isSendingRef.current = true;
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    messageIdRef.current += 1;
    const userMessage = {
      id: `user-${messageIdRef.current}`,
      role: "user",
      content: messageContent,
    };
    const conversation = [
      ...messages
        .filter((message) => message.id !== WELCOME_MESSAGE.id)
        .map(({ role, content: messageContent }) => ({
          role,
          content: messageContent,
        })),
      { role: "user", content: messageContent },
    ];

    setMessages((current) => [...current, userMessage]);
    setError("");
    setIsLoading(true);

    try {
      const response = await askClaudeChat({
        messagesHistory: conversation,
        catalogData: prepareCatalogContext(catalog),
      });

      if (requestId !== requestIdRef.current) return;

      messageIdRef.current += 1;
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${messageIdRef.current}`,
          role: "assistant",
          content: response,
        },
      ]);
    } catch (requestError) {
      if (requestId === requestIdRef.current) {
        isSendingRef.current = false;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Something went wrong while preparing the AI response."
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        isSendingRef.current = false;
        setIsLoading(false);
      }
    }
  }

  function clearChat() {
    requestIdRef.current += 1;
    isSendingRef.current = false;
    setMessages([WELCOME_MESSAGE]);
    setError("");
    setIsLoading(false);
  }

  return (
    <div className="chat-widget">
      {isOpen && (
        <section
          id="ai-chat-window"
          className="chat-section chat-window"
          role="dialog"
          aria-modal="false"
          aria-labelledby="chat-heading"
        >
          <div className="chat-header">
            <div>
              <p className="eyebrow">Assistant</p>
              <h2 id="chat-heading">AI Assistant</h2>
            </div>
            <div className="chat-header-actions">
              <button
                className="chat-clear"
                type="button"
                onClick={clearChat}
              >
                Clear Chat
              </button>
              <button
                className="chat-close"
                type="button"
                aria-label="Close chat"
                onClick={() => setIsOpen(false)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
          </div>

          <ChatMessages messages={messages} isLoading={isLoading} />

          {error && (
            <p className="chat-error" role="alert">
              {error}
            </p>
          )}

          <ChatInput onSend={sendMessage} isLoading={isLoading} />
        </section>
      )}

      <button
        className="chat-toggle"
        type="button"
        aria-label={isOpen ? "Hide AI assistant" : "Open AI assistant"}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? "ai-chat-window" : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="chat-toggle__label">Ask AI</span>
      </button>
    </div>
  );
}
