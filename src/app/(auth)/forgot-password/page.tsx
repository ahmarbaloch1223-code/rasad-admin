"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";

export default function Page() {
  const [email, setEmail] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest<{ sent: boolean; devResetToken?: string }>("/admin/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      toast.success("If that account exists, reset instructions have been sent");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to request reset");
    }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-6">
      <section className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_8px_24px_rgba(20,33,26,.10)]">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]">
          R
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Forgot password</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Enter your account email or phone to receive a reset link.
        </p>
        <form onSubmit={handleSubmit}>
          <Input className="mt-6" type="email" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <Button className="mt-4 w-full" type="submit">Continue</Button>
        </form>
      </section>
    </main>
  );
}
