import {
  DEFAULT_EDUCATION_LEVEL,
  DEFAULT_SUBJECT,
  DEFAULT_TUTOR_MODE,
  STORAGE_KEYS,
} from "@/lib/constants";
import type {
  Conversation,
  ChatMessage,
  EducationLevel,
  Subject,
  TutorMode,
} from "@/lib/types";
import { createId, downloadTextFile } from "@/lib/utils";

export function createConversation(
  overrides?: Partial<
    Pick<Conversation, "subject" | "educationLevel" | "tutorMode">
  >,
): Conversation {
  const now = new Date().toISOString();
  return {
    id: createId("conversation"),
    title: "New conversation",
    subject: overrides?.subject ?? DEFAULT_SUBJECT,
    educationLevel: overrides?.educationLevel ?? DEFAULT_EDUCATION_LEVEL,
    tutorMode: overrides?.tutorMode ?? DEFAULT_TUTOR_MODE,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function generateConversationTitle(question: string) {
  const normalized = question.replace(/\s+/g, " ").trim();
  if (!normalized) return "New conversation";
  return normalized.length > 52
    ? `${normalized.slice(0, 49).trim()}…`
    : normalized;
}

export function readConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.conversations);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Conversation[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  } catch {
    return [];
  }
}

export function writeConversations(conversations: Conversation[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      STORAGE_KEYS.conversations,
      JSON.stringify(conversations),
    );
  } catch {
    // Local storage can be unavailable or full. The in-memory conversation remains usable.
  }
}

export function readActiveConversationId() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEYS.activeConversation);
}

export function writeActiveConversationId(id: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (id) localStorage.setItem(STORAGE_KEYS.activeConversation, id);
    else localStorage.removeItem(STORAGE_KEYS.activeConversation);
  } catch {
    // Continue without persistence when storage is blocked.
  }
}

export function exportConversationMarkdown(conversation: Conversation) {
  const frontMatter = [
    `# ${conversation.title}`,
    "",
    `- Subject: ${conversation.subject}`,
    `- Education level: ${conversation.educationLevel}`,
    `- Tutor mode: ${conversation.tutorMode}`,
    `- Created: ${new Date(conversation.createdAt).toLocaleString("en-US")}`,
    "",
  ].join("\n");

  const transcript = conversation.messages
    .map((message) => {
      const label = message.role === "user" ? "Student" : "StudyHorse";
      const attachments = message.attachments?.length
        ? `\n\n_Attachments: ${message.attachments.map((file) => file.name).join(", ")}_`
        : "";
      return `## ${label}\n\n${message.content}${attachments}`;
    })
    .join("\n\n---\n\n");

  const safeName =
    conversation.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "studyhorse-conversation";
  downloadTextFile(`${safeName}.md`, `${frontMatter}${transcript}\n`);
}

export function updateConversationSettings(
  conversation: Conversation,
  settings: {
    subject?: Subject;
    educationLevel?: EducationLevel;
    tutorMode?: TutorMode;
  },
) {
  return { ...conversation, ...settings, updatedAt: new Date().toISOString() };
}

export function replaceMessage(
  conversation: Conversation,
  message: ChatMessage,
) {
  return {
    ...conversation,
    messages: conversation.messages.map((item) =>
      item.id === message.id ? message : item,
    ),
    updatedAt: new Date().toISOString(),
  };
}
