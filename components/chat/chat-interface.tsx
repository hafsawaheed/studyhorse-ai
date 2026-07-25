"use client";

import * as React from "react";
import { BookOpen, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Composer } from "@/components/chat/composer";
import { Message } from "@/components/chat/message";
import { ThinkingIndicator } from "@/components/chat/thinking-indicator";
import { TutorSettings } from "@/components/settings/tutor-settings";
import { streamTutorResponse } from "@/lib/api-client";
import { SUGGESTED_QUESTIONS } from "@/lib/constants";
import type {
  AppPreferences,
  ChatMessage,
  Conversation,
  EducationLevel,
  Feedback,
  PendingAttachment,
  Subject,
  TutorMode,
  TutorRequestPayload,
} from "@/lib/types";
import { createId } from "@/lib/utils";

interface ChatInterfaceProps {
  conversation: Conversation | null;
  subject: Subject;
  educationLevel: EducationLevel;
  tutorMode: TutorMode;
  preferences: AppPreferences;
  onSettingsChange: (settings: {
    subject?: Subject;
    educationLevel?: EducationLevel;
    tutorMode?: TutorMode;
  }) => void;
  ensureConversation: (settings: {
    subject: Subject;
    educationLevel: EducationLevel;
    tutorMode: TutorMode;
  }) => Conversation;
  appendMessage: (conversationId: string, message: ChatMessage) => void;
  updateMessage: (
    conversationId: string,
    messageId: string,
    updates: Partial<ChatMessage>,
  ) => void;
  removeLastAssistantMessage: (
    conversationId: string,
  ) => ChatMessage | undefined;
  setFeedback: (
    conversationId: string,
    messageId: string,
    feedback: Feedback,
  ) => void;
}

export function ChatInterface({
  conversation,
  subject,
  educationLevel,
  tutorMode,
  preferences,
  onSettingsChange,
  ensureConversation,
  appendMessage,
  updateMessage,
  removeLastAssistantMessage,
  setFeedback,
}: ChatInterfaceProps) {
  const [draft, setDraft] = React.useState("");
  const [attachments, setAttachments] = React.useState<PendingAttachment[]>([]);
  const [streaming, setStreaming] = React.useState(false);
  const abortRef = React.useRef<AbortController | null>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const lastRequestRef = React.useRef<{
    conversationId: string;
    question: string;
    attachments: PendingAttachment[];
  } | null>(null);

  const messages = conversation?.messages ?? [];

  React.useEffect(() => {
    if (!preferences.autoScroll) return;
    bottomRef.current?.scrollIntoView({
      behavior: streaming ? "auto" : "smooth",
      block: "end",
    });
  }, [messages, preferences.autoScroll, streaming]);

  const attachmentsRef = React.useRef<PendingAttachment[]>([]);
  React.useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);
  React.useEffect(
    () => () => {
      abortRef.current?.abort();
      attachmentsRef.current.forEach(
        (attachment) =>
          attachment.previewUrl && URL.revokeObjectURL(attachment.previewUrl),
      );
    },
    [],
  );

  async function sendTutorRequest({
    question,
    pendingFiles,
    appendUser = true,
    baseConversation = conversation,
  }: {
    question: string;
    pendingFiles: PendingAttachment[];
    appendUser?: boolean;
    baseConversation?: Conversation | null;
  }) {
    const normalizedQuestion = question.trim();
    if ((!normalizedQuestion && pendingFiles.length === 0) || streaming) return;

    const target =
      baseConversation ??
      ensureConversation({ subject, educationLevel, tutorMode });
    const userMessage: ChatMessage = {
      id: createId("message"),
      role: "user",
      content:
        normalizedQuestion ||
        "Please help me understand the attached homework material.",
      createdAt: new Date().toISOString(),
      attachments: pendingFiles.map((attachment) => ({
        id: attachment.id,
        name: attachment.file.name,
        type: attachment.file.type,
        size: attachment.file.size,
      })),
      feedback: null,
    };
    const assistantMessage: ChatMessage = {
      id: createId("message"),
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      feedback: null,
    };

    if (appendUser) {
      appendMessage(target.id, userMessage);
      lastRequestRef.current = {
        conversationId: target.id,
        question: userMessage.content,
        attachments: pendingFiles.map((attachment) => ({
          ...attachment,
          previewUrl: undefined,
        })),
      };
    }
    appendMessage(target.id, assistantMessage);

    let historySource = target.messages;
    if (!appendUser) {
      const lastUserIndex = [...target.messages]
        .map((message) => message.role)
        .lastIndexOf("user");
      historySource =
        lastUserIndex >= 0
          ? target.messages.slice(0, lastUserIndex)
          : target.messages;
    }
    const payload: TutorRequestPayload = {
      question: userMessage.content,
      subject: target.subject,
      educationLevel: target.educationLevel,
      tutorMode: target.tutorMode,
      history: historySource
        .slice(-12)
        .map((message) => ({
          role: message.role,
          content: message.content.slice(0, 12_000),
        })),
      showPracticeQuestion: preferences.showPracticeQuestion,
    };

    const controller = new AbortController();
    abortRef.current = controller;
    setStreaming(true);
    let accumulated = "";

    try {
      await streamTutorResponse({
        payload,
        attachments: pendingFiles,
        signal: controller.signal,
        onChunk(chunk) {
          accumulated += chunk;
          updateMessage(target.id, assistantMessage.id, {
            content: accumulated,
            error: false,
          });
        },
      });
    } catch (error) {
      if (controller.signal.aborted) {
        updateMessage(target.id, assistantMessage.id, {
          content: accumulated || "_Response stopped._",
          error: false,
        });
      } else {
        const friendly =
          error instanceof Error && error.message
            ? error.message
            : "StudyHorse could not answer that request right now. Please try again.";
        updateMessage(target.id, assistantMessage.id, {
          content: accumulated
            ? `${accumulated}\n\n> **Note:** ${friendly}`
            : `> **StudyHorse could not answer:** ${friendly}`,
          error: true,
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  }

  async function handleSubmit() {
    const question = draft;
    const pendingFiles = attachments;
    setDraft("");
    setAttachments([]);
    await sendTutorRequest({ question, pendingFiles });
    pendingFiles.forEach(
      (attachment) =>
        attachment.previewUrl && URL.revokeObjectURL(attachment.previewUrl),
    );
  }

  function handleSuggestedQuestion(question: string) {
    setDraft(question);
    window.requestAnimationFrame(() =>
      document
        .querySelector<HTMLTextAreaElement>(
          'textarea[aria-label="Homework question"]',
        )
        ?.focus(),
    );
  }

  async function regenerate() {
    if (!conversation || streaming) return;
    const lastUser = [...conversation.messages]
      .reverse()
      .find((message) => message.role === "user");
    if (!lastUser) return;
    removeLastAssistantMessage(conversation.id);
    const remembered =
      lastRequestRef.current?.conversationId === conversation.id
        ? lastRequestRef.current
        : null;
    await sendTutorRequest({
      question: remembered?.question ?? lastUser.content,
      pendingFiles: remembered?.attachments ?? [],
      appendUser: false,
      baseConversation: conversation,
    });
  }

  async function followUp(prompt: string) {
    await sendTutorRequest({
      question: prompt,
      pendingFiles: [],
      appendUser: true,
      baseConversation: conversation,
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="border-b bg-background/70 px-4 py-3 backdrop-blur-xl md:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight">
                {conversation?.title ?? "Start a new learning session"}
              </h1>
              <p className="text-sm text-muted-foreground">
                Learn the reasoning, not just the answer.
              </p>
            </div>
            <Badge variant="success" className="hidden gap-1.5 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Server-secured Gemini
            </Badge>
          </div>
          <TutorSettings
            subject={subject}
            educationLevel={educationLevel}
            tutorMode={tutorMode}
            onSubjectChange={(value) => onSettingsChange({ subject: value })}
            onEducationLevelChange={(value) =>
              onSettingsChange({ educationLevel: value })
            }
            onTutorModeChange={(value) =>
              onSettingsChange({ tutorMode: value })
            }
          />
        </div>
      </header>

      <div
        className="min-h-0 flex-1 overflow-y-auto"
        aria-live="polite"
        aria-busy={streaming}
      >
        <div className="mx-auto flex min-h-full max-w-5xl flex-col px-4 py-6 md:px-6 md:py-8">
          {messages.length === 0 ? (
            <div className="my-auto py-8">
              <div className="mx-auto max-w-2xl text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="h-7 w-7" />
                </div>
                <h2 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
                  What are you learning today?
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
                  Ask for an explanation, upload a worksheet, check your
                  attempt, or practice one question at a time.
                </p>
              </div>

              <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((question, index) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => handleSuggestedQuestion(question)}
                    className="glass-panel flex items-start gap-3 rounded-2xl p-4 text-left transition-transform hover:-translate-y-0.5 hover:border-primary/30"
                  >
                    {index % 2 === 0 ? (
                      <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    ) : (
                      <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    )}
                    <span className="text-sm font-medium leading-6">
                      {question}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div
              className={`space-y-7 ${preferences.compactAnswers ? "[&_.message-prose]:text-sm [&_.message-prose]:leading-6" : ""}`}
            >
              {messages.map((message, index) => {
                const isLastAssistant =
                  message.role === "assistant" &&
                  !messages
                    .slice(index + 1)
                    .some((item) => item.role === "assistant");
                const isStreamingMessage =
                  streaming &&
                  index === messages.length - 1 &&
                  message.role === "assistant";
                return (
                  <div key={message.id}>
                    {isStreamingMessage && !message.content ? (
                      <div className="flex gap-3">
                        <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                          <Sparkles className="h-4 w-4" />
                        </div>
                        <div className="glass-panel rounded-2xl rounded-bl-md px-4 py-4">
                          <ThinkingIndicator />
                        </div>
                      </div>
                    ) : (
                      <Message
                        message={message}
                        isLastAssistant={isLastAssistant}
                        streaming={isStreamingMessage}
                        onFeedback={(feedback) =>
                          conversation &&
                          setFeedback(conversation.id, message.id, feedback)
                        }
                        onRegenerate={regenerate}
                        onFollowUp={followUp}
                        showPracticeAction={preferences.showPracticeQuestion}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <footer className="border-t bg-background/75 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl md:px-6">
        <div className="mx-auto max-w-5xl">
          <Composer
            value={draft}
            onChange={setDraft}
            attachments={attachments}
            onAttachmentsChange={setAttachments}
            onSubmit={handleSubmit}
            onStop={() => abortRef.current?.abort()}
            tutorMode={tutorMode}
            streaming={streaming}
          />
          <p className="mt-2 text-center text-xs leading-5 text-muted-foreground">
            Do not enter passwords or highly sensitive personal data. Uploaded
            material is sent to Google&apos;s AI service for processing. AI can
            make mistakes, so verify important answers.
          </p>
        </div>
      </footer>
    </div>
  );
}
