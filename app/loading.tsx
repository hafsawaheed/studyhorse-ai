export default function Loading() {
  return (
    <main
      className="flex h-dvh items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="glass-panel flex items-center gap-3 rounded-2xl px-5 py-4 text-sm text-muted-foreground">
        <span
          className="h-2.5 w-2.5 animate-pulse rounded-full bg-primary"
          aria-hidden="true"
        />
        Opening StudyHorse…
      </div>
    </main>
  );
}
