"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth-store";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Signed in successfully");
      router.replace("/");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  }
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_440px]">
      <section className="hidden bg-[var(--primary)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 font-bold">
            R
          </span>
          <span className="font-semibold">Rasad Admin</span>
        </div>
        <div>
          <p className="max-w-lg text-4xl font-semibold tracking-tight">
            Run every order, warehouse, and delivery with confidence.
          </p>
        </div>
        <p className="text-sm text-white/70">Rasad Operations Platform</p>
      </section>
      <section className="flex items-center justify-center p-8">
        <form className="w-full max-w-sm" onSubmit={handleSubmit}>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Sign in to your Rasad account.</p>
          <label className="mt-8 block text-sm font-medium">
            Email or phone
            <Input className="mt-2" type="email" placeholder="admin@rasad.pk" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Password
            <Input className="mt-2" type="password" placeholder="••••••••" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
          </label>
          <Button className="mt-6 w-full" type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign in"}
          </Button>
          <button type="button" onClick={() => router.push("/forgot-password")} className="mt-4 w-full text-sm text-[var(--primary)]">
            Forgot password?
          </button>
        </form>
      </section>
    </main>
  );
}
