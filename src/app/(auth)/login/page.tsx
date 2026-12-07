"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Boxes, PackageCheck, ShoppingBag } from "lucide-react";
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
    <main className="min-h-screen bg-[var(--background)] p-3 sm:p-5 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(420px,.9fr)] lg:gap-5">
      <section className="relative hidden min-h-[calc(100vh-40px)] overflow-hidden rounded-[28px] bg-[#173b2d] p-10 text-white shadow-[0_24px_70px_rgba(12,35,25,.2)] lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(180deg, rgba(10, 32, 23, .62) 0%, rgba(10, 32, 23, .3) 38%, rgba(10, 32, 23, .72) 100%), linear-gradient(90deg, rgba(10, 32, 23, .32), transparent 90%), url('/images/fresh-produce.jpg')",
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_10%,rgba(255,255,255,.14),transparent_38%)]" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10 text-lg font-bold ring-1 ring-white/15">
            R
          </span>
          <span>
            <span className="block font-semibold tracking-tight">Rasad Admin</span>
            <span className="mt-0.5 block text-xs text-white/65">Store management</span>
          </span>
        </div>
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-white/85">FRESHER SHOPPING. SIMPLER BUSINESS.</p>
          <h1 className="mt-4 max-w-xl text-4xl leading-[1.12] font-semibold tracking-tight xl:text-5xl">
            Your whole business, in one clear view.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/75">
            Manage orders, products, stock, and customers from one easy-to-use workspace.
          </p>
          <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
            {[
              { label: "Orders", Icon: ShoppingBag },
              { label: "Products", Icon: PackageCheck },
              { label: "Stock", Icon: Boxes },
            ].map(({ label, Icon }) => (
              <div key={label} className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/15 px-3 py-3 text-sm text-white shadow-sm backdrop-blur-md">
                <Icon className="h-4 w-4 text-white/75" />
                {label}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/60">Rasad Store Management</p>
      </section>
      <section className="flex min-h-[calc(100vh-24px)] items-center justify-center rounded-[28px] bg-[var(--surface)] px-5 py-12 sm:px-10 lg:min-h-[calc(100vh-40px)]">
        <div className="w-full max-w-[390px]">
          <div className="mb-9 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--primary)] text-lg font-bold text-[var(--primary-foreground)]">
              R
            </span>
            <p className="mt-3 text-sm font-semibold">Rasad Admin</p>
          </div>
          <div className="mb-8">
            <p className="text-sm font-medium text-[var(--primary)]">Welcome back</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Sign in to your account</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Enter your work email and password to continue.
            </p>
          </div>
          <form onSubmit={handleSubmit}>
            <label className="block text-sm font-medium" htmlFor="email">
              Work email
              <Input
                id="email"
                className="mt-2 h-12 rounded-xl px-3.5"
                type="email"
                autoComplete="username"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="mt-5 block text-sm font-medium" htmlFor="password">
              Password
              <Input
                id="password"
                className="mt-2 h-12 rounded-xl px-3.5"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
              />
            </label>
            <button
              type="button"
              onClick={() => router.push("/forgot-password")}
              className="mt-3 block ms-auto text-sm font-medium text-[var(--primary)] hover:underline"
            >
              Forgot password?
            </button>
            <Button className="mt-7 h-12 w-full rounded-xl" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
              {!submitting ? <ArrowRight className="h-4 w-4" /> : null}
            </Button>
          </form>
          <p className="mt-8 text-center text-xs leading-5 text-[var(--muted)]">
            Need help signing in? Contact your store administrator.
          </p>
        </div>
      </section>
    </main>
  );
}
