export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only fixed start-4 top-4 z-[100] rounded-md bg-[var(--primary)] px-4 py-2 text-sm font-medium text-[var(--primary-foreground)] focus:not-sr-only"
    >
      Skip to main content
    </a>
  );
}
