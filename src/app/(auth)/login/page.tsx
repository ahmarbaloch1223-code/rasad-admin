import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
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
        <form className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">Sign in to your Rasad account.</p>
          <label className="mt-8 block text-sm font-medium">
            Email or phone
            <Input className="mt-2" type="text" placeholder="admin@rasad.pk" />
          </label>
          <label className="mt-4 block text-sm font-medium">
            Password
            <Input className="mt-2" type="password" placeholder="••••••••" />
          </label>
          <Button className="mt-6 w-full" type="button">
            Sign in
          </Button>
          <button type="button" className="mt-4 w-full text-sm text-[var(--primary)]">
            Forgot password?
          </button>
        </form>
      </section>
    </main>
  );
}
