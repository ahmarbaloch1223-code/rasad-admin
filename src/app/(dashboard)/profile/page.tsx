"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth-store";

export default function Page() {
  const profile = useAuthStore((state) => state.profile);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const [name, setName] = useState(() => profile?.name ?? "");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await updateProfile(name);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update profile");
    }
  }
  return (
    <>
      <PageHeader
        title="My profile"
        description="Account security, preferences, and active sessions."
      />
      <form onSubmit={handleSubmit} className="grid max-w-3xl gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <label className="block text-sm font-medium">
          Name
          <Input className="mt-2" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
        </label>
        <div>
          <p className="text-xs text-[var(--muted)]">Email</p>
          <p className="mt-1 font-medium">{profile?.email ?? "—"}</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Role</p>
          <p className="mt-1 font-medium">{profile?.roles?.join(", ") || "—"}</p>
        </div>
        <div>
          <Button type="submit">Save changes</Button>
        </div>
      </form>
    </>
  );
}
