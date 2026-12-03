import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-6">
      <div className="text-center">
        <p className="text-sm font-semibold text-[var(--primary)]">404</p>
        <h1 className="mt-2 text-3xl font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          The Rasad dashboard page you requested does not exist.
        </p>
        <Link href="/" className="mt-6 inline-flex">
          <Button>Back to overview</Button>
        </Link>
      </div>
    </main>
  );
}
