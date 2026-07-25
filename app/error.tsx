"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section
        className="glass-panel w-full max-w-md rounded-3xl p-7 text-center"
        role="alert"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-xl font-semibold">
          StudyHorse hit an unexpected problem
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Your locally saved conversations are still in this browser. Reload
          this view to continue.
        </p>
        <Button className="mt-5 gap-2" onClick={reset}>
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      </section>
    </main>
  );
}
