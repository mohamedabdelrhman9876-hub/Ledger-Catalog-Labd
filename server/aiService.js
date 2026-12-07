export class AIProviderNotConfiguredError extends Error {
  constructor() {
    super(
      "AI provider is not configured. Add the teacher-provided integration after its documentation is available."
    );
    this.name = "AIProviderNotConfiguredError";
  }
}

export async function generateAssistantReply({
  messages,
  catalog,
  knowledgeBase,
}) {
  if (
    !Array.isArray(messages) ||
    !Array.isArray(catalog) ||
    typeof knowledgeBase?.personalInfo !== "string" ||
    typeof knowledgeBase?.projectsInfo !== "string"
  ) {
    throw new Error("Chat context is not ready for the AI provider.");
  }

  throw new AIProviderNotConfiguredError();
}
