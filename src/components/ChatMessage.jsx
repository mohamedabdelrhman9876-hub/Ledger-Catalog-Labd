export function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <article
      className={`chat-message ${
        isUser ? "chat-message--user" : "chat-message--assistant"
      }`}
    >
      <p className="chat-message__author">
        {isUser ? "You" : "AI Assistant"}
      </p>
      <div className="chat-message__bubble">{message.content}</div>
    </article>
  );
}
