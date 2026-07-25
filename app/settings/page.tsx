"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  Monitor,
  Moon,
  Settings2,
  Sun,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { usePreferences } from "@/hooks/use-preferences";
import { cn } from "@/lib/utils";

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border p-4 hover:bg-muted/40">
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm leading-5 text-muted-foreground">
          {description}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { preferences, setPreferences } = usePreferences();
  const { theme, setTheme } = useTheme();

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="icon">
              <Link href="/" aria-label="Back to StudyHorse">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Settings
              </h1>
              <p className="text-sm text-muted-foreground">
                Adjust StudyHorse on this browser.
              </p>
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <BookOpenCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="space-y-5">
          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings2 className="h-5 w-5 text-primary" />
                Learning preferences
              </CardTitle>
              <CardDescription>
                These settings are stored locally and do not require an account.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ToggleRow
                title="Compact answers"
                description="Use slightly smaller text and tighter spacing in tutor responses."
                checked={preferences.compactAnswers}
                onChange={(checked) =>
                  setPreferences((current) => ({
                    ...current,
                    compactAnswers: checked,
                  }))
                }
              />
              <ToggleRow
                title="Auto-scroll during responses"
                description="Keep the newest streamed content visible while StudyHorse answers."
                checked={preferences.autoScroll}
                onChange={(checked) =>
                  setPreferences((current) => ({
                    ...current,
                    autoScroll: checked,
                  }))
                }
              />
              <ToggleRow
                title="Practice-question guidance"
                description="Encourage a similar practice question after complex explanations."
                checked={preferences.showPracticeQuestion}
                onChange={(checked) =>
                  setPreferences((current) => ({
                    ...current,
                    showPracticeQuestion: checked,
                  }))
                }
              />
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Choose a theme or follow your device setting.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { value: "light", label: "Light", icon: Sun },
                  { value: "dark", label: "Dark", icon: Moon },
                  { value: "system", label: "System", icon: Monitor },
                ].map((option) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTheme(option.value)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-4 text-left transition-colors",
                        theme === option.value
                          ? "border-primary bg-primary/10"
                          : "hover:bg-muted/50",
                      )}
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <span className="font-medium">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle>Storage</CardTitle>
              <CardDescription>
                Conversation history is stored in this browser&apos;s local
                storage for the first version.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm leading-6 text-muted-foreground">
              Clearing browser site data removes StudyHorse history and
              preferences. Conversations are not synced between devices. Export
              important conversations as Markdown from the sidebar.
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
