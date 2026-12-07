import { useEffect, useRef } from "react";
import { ChatMessage } from "./ChatMessage";

export function ChatMessages({ messages, isLoading }) {
  const latestMessageRef = useRef(null);

  useEffect(() => {
    latestMessageRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  return (
    <div
      className="chat-messages"
      role="log"
      aria-label="Chat messages"
      aria-live="polite"
    >
      {messages.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}
      {isLoading && (
        <div className="chat-loading" role="status">
          <span className="chat-spinner" aria-hidden="true" />
          Waiting for an AI response...
        </div>
      )}
      <div ref={latestMessageRef} aria-hidden="true" />
    </div>
  );
}
