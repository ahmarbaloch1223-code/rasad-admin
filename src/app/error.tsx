"use client";

import { ErrorState } from "@/components/common/error-state";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="p-6">
      <ErrorState onRetry={reset} />
    </main>
  );
}
