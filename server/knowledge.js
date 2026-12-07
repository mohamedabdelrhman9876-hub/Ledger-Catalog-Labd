import { readFile } from "node:fs/promises";

export async function loadKnowledgeBase() {
  const [personalInfo, projectsInfo] = await Promise.all([
    readFile(
      new URL("../src/knowledge/personal-info.md", import.meta.url),
      "utf8"
    ),
    readFile(
      new URL("../src/knowledge/projects-info.md", import.meta.url),
      "utf8"
    ),
  ]);

  return { personalInfo, projectsInfo };
}
