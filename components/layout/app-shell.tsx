"use client";

import * as React from "react";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { ThemeToggle } from "@/components/theme-toggle";
import { Sidebar } from "@/components/layout/sidebar";
import { ChatInterface } from "@/components/chat/chat-interface";

import { useConversations } from "@/hooks/use-conversations";
import { usePreferences } from "@/hooks/use-preferences";

import {
  DEFAULT_EDUCATION_LEVEL,
  DEFAULT_SUBJECT,
  DEFAULT_TUTOR_MODE,
} from "@/lib/constants";

import { exportConversationMarkdown } from "@/lib/conversations";

import type { EducationLevel, Subject, TutorMode } from "@/lib/types";

export function AppShell() {
  const conversations = useConversations();
  const { preferences } = usePreferences();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const [subject, setSubject] = React.useState<Subject>(DEFAULT_SUBJECT);

  const [educationLevel, setEducationLevel] = React.useState<EducationLevel>(
    DEFAULT_EDUCATION_LEVEL,
  );

  const [tutorMode, setTutorMode] =
    React.useState<TutorMode>(DEFAULT_TUTOR_MODE);

  const activeConversation = conversations.activeConversation;

  /*
    Active conversation is the main source of truth.
    Local state is only used before a conversation exists.
  */
  const currentSubject = activeConversation?.subject ?? subject;

  const currentEducationLevel =
    activeConversation?.educationLevel ?? educationLevel;

  const currentTutorMode = activeConversation?.tutorMode ?? tutorMode;

  function updateSettings(settings: {
    subject?: Subject;
    educationLevel?: EducationLevel;
    tutorMode?: TutorMode;
  }) {
    if (settings.subject) {
      setSubject(settings.subject);
    }

    if (settings.educationLevel) {
      setEducationLevel(settings.educationLevel);
    }

    if (settings.tutorMode) {
      setTutorMode(settings.tutorMode);
    }

    const active = conversations.activeConversation;

    if (!active) return;

    conversations.updateConversation(active.id, (conversation) => ({
      ...conversation,
      ...settings,
      updatedAt: new Date().toISOString(),
    }));
  }

  function createNew() {
    conversations.newConversation({
      subject: currentSubject,
      educationLevel: currentEducationLevel,
      tutorMode: currentTutorMode,
    });

    setMobileOpen(false);
  }

  if (!conversations.hydrated) {
    return (
      <div
        className="flex h-dvh items-center justify-center"
        role="status"
        aria-live="polite"
      >
        <div className="glass-panel flex items-center gap-3 rounded-2xl px-5 py-4 text-sm text-muted-foreground">
          <span
            className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary"
            aria-hidden="true"
          />
          Loading your StudyHorse workspace…
        </div>
      </div>
    );
  }

  const sidebarProps = {
    conversations: conversations.conversations,
    activeId: conversations.activeId,

    collapsed,

    onCollapsedChange: setCollapsed,

    onSelect: (id: string) => {
      conversations.setActiveId(id);
      setMobileOpen(false);
    },

    onNew: createNew,

    onRename: conversations.renameConversation,

    onDelete: conversations.deleteConversation,

    onClearAll: conversations.clearAll,

    onExport: exportConversationMarkdown,
  };

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Desktop Sidebar */}
      <div
        className={`hidden shrink-0 border-r transition-[width] duration-200 md:block ${
          collapsed ? "w-[72px]" : "w-[304px]"
        }`}
      >
        <Sidebar {...sidebarProps} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <div
          className="
          flex h-14 items-center justify-between
          border-b bg-background/80
          px-3 backdrop-blur-xl
          md:hidden
          "
        >
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open navigation">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>

            <SheetContent side="left">
              <SheetTitle className="sr-only">StudyHorse navigation</SheetTitle>

              <SheetDescription className="sr-only">
                Open conversations, settings, and privacy information.
              </SheetDescription>

              <Sidebar {...sidebarProps} collapsed={false} mobile />
            </SheetContent>
          </Sheet>

          <div className="font-semibold tracking-tight">StudyHorse</div>

          <ThemeToggle />
        </div>

        {/* Desktop Header */}
        <div
          className="
          hidden h-14 items-center
          justify-end border-b
          bg-background/60 px-4
          md:flex
          "
        >
          <ThemeToggle />
        </div>

        <ChatInterface
          conversation={conversations.activeConversation}
          subject={currentSubject}
          educationLevel={currentEducationLevel}
          tutorMode={currentTutorMode}
          preferences={preferences}
          onSettingsChange={updateSettings}
          ensureConversation={conversations.ensureConversation}
          appendMessage={conversations.appendMessage}
          updateMessage={conversations.updateMessage}
          removeLastAssistantMessage={conversations.removeLastAssistantMessage}
          setFeedback={conversations.setFeedback}
        />
      </div>
    </div>
  );
}
