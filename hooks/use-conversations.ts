"use client";

import * as React from "react";
import {
  createConversation,
  generateConversationTitle,
  readActiveConversationId,
  readConversations,
  writeActiveConversationId,
  writeConversations,
} from "@/lib/conversations";
import type { ChatMessage, Conversation, EducationLevel, Feedback, Subject, TutorMode } from "@/lib/types";

export function useConversations() {
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [activeId, setActiveIdState] = React.useState<string | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    const stored = readConversations();
    const storedActive = readActiveConversationId();
    setConversations(stored);
    setActiveIdState(storedActive && stored.some((item) => item.id === storedActive) ? storedActive : stored[0]?.id ?? null);
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    writeConversations(conversations);
  }, [conversations, hydrated]);

  React.useEffect(() => {
    if (!hydrated) return;
    writeActiveConversationId(activeId);
  }, [activeId, hydrated]);

  const activeConversation = React.useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? null,
    [activeId, conversations],
  );

  const setActiveId = React.useCallback((id: string | null) => setActiveIdState(id), []);

  const newConversation = React.useCallback(
    (settings?: { subject?: Subject; educationLevel?: EducationLevel; tutorMode?: TutorMode }) => {
      const conversation = createConversation(settings);
      setConversations((current) => [conversation, ...current]);
      setActiveIdState(conversation.id);
      return conversation;
    },
    [],
  );

  const ensureConversation = React.useCallback(
    (settings: { subject: Subject; educationLevel: EducationLevel; tutorMode: TutorMode }) => {
      if (activeConversation) return activeConversation;
      return newConversation(settings);
    },
    [activeConversation, newConversation],
  );

  const updateConversation = React.useCallback((id: string, updater: (conversation: Conversation) => Conversation) => {
    setConversations((current) =>
      current
        .map((conversation) => (conversation.id === id ? updater(conversation) : conversation))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    );
  }, []);

  const appendMessage = React.useCallback(
    (conversationId: string, message: ChatMessage) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        title: conversation.messages.length === 0 && message.role === "user" ? generateConversationTitle(message.content) : conversation.title,
        messages: [...conversation.messages, message],
        updatedAt: new Date().toISOString(),
      }));
    },
    [updateConversation],
  );

  const updateMessage = React.useCallback(
    (conversationId: string, messageId: string, updates: Partial<ChatMessage>) => {
      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: conversation.messages.map((message) => (message.id === messageId ? { ...message, ...updates } : message)),
        updatedAt: new Date().toISOString(),
      }));
    },
    [updateConversation],
  );

  const removeLastAssistantMessage = React.useCallback(
    (conversationId: string) => {
      let removed: ChatMessage | undefined;
      updateConversation(conversationId, (conversation) => {
        const messages = [...conversation.messages];
        for (let index = messages.length - 1; index >= 0; index -= 1) {
          if (messages[index].role === "assistant") {
            removed = messages[index];
            messages.splice(index, 1);
            break;
          }
        }
        return { ...conversation, messages, updatedAt: new Date().toISOString() };
      });
      return removed;
    },
    [updateConversation],
  );

  const setFeedback = React.useCallback(
    (conversationId: string, messageId: string, feedback: Feedback) => updateMessage(conversationId, messageId, { feedback }),
    [updateMessage],
  );

  const renameConversation = React.useCallback(
    (id: string, title: string) => updateConversation(id, (conversation) => ({ ...conversation, title: title.trim() || conversation.title, updatedAt: new Date().toISOString() })),
    [updateConversation],
  );

  const deleteConversation = React.useCallback((id: string) => {
    setConversations((current) => {
      const next = current.filter((conversation) => conversation.id !== id);
      setActiveIdState((active) => (active === id ? next[0]?.id ?? null : active));
      return next;
    });
  }, []);

  const clearAll = React.useCallback(() => {
    setConversations([]);
    setActiveIdState(null);
  }, []);

  return {
    conversations,
    activeConversation,
    activeId,
    hydrated,
    setActiveId,
    newConversation,
    ensureConversation,
    updateConversation,
    appendMessage,
    updateMessage,
    removeLastAssistantMessage,
    setFeedback,
    renameConversation,
    deleteConversation,
    clearAll,
  };
}
