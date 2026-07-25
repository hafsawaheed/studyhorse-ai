export function ThinkingIndicator() {
  return (
    <div
      className="flex items-center gap-3 text-sm text-muted-foreground"
      role="status"
      aria-live="polite"
    >
      <span className="flex gap-1" aria-hidden="true">
        <span className="h-2 w-2 animate-pulse-dot rounded-full bg-primary" />
        <span className="h-2 w-2 animate-pulse-dot rounded-full bg-primary [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-pulse-dot rounded-full bg-primary [animation-delay:300ms]" />
      </span>
      StudyHorse is thinking…
    </div>
  );
}
