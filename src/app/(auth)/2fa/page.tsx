import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Page() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-6">
      <section className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_8px_24px_rgba(20,33,26,.10)]">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]">
          R
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Two-factor verification</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Enter the 6-digit verification code sent to your device.
        </p>
        <Input className="mt-6" placeholder="Email or phone" />
        <Button className="mt-4 w-full">Continue</Button>
      </section>
    </main>
  );
}
