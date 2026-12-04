"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";

export default function Page() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest<{ reset: boolean }>("/admin/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      toast.success("Password reset successfully");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to reset password");
    }
  }
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--background)] p-6">
      <section className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[0_8px_24px_rgba(20,33,26,.10)]">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]">
          R
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Reset password</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Choose a strong password for your Rasad account.
        </p>
        <form onSubmit={handleSubmit}>
          <Input className="mt-6" placeholder="Reset token" value={token} onChange={(event) => setToken(event.target.value)} required />
          <Input className="mt-3" type="password" placeholder="New password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
          <Button className="mt-4 w-full" type="submit">Reset password</Button>
        </form>
      </section>
    </main>
  );
}
