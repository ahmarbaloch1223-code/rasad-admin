"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/auth-store";

export function ProfilePage() {
  const profile = useAuthStore((state) => state.profile);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const changePassword = useAuthStore((state) => state.changePassword);
  const [name, setName] = useState(() => profile?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(name);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match");
      return;
    }
    if (newPassword === currentPassword) {
      toast.error("Choose a new password different from your current one");
      return;
    }

    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password changed. Other active sessions have been signed out.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to change password");
    } finally {
      setChangingPassword(false);
    }
  }
  return (
    <>
      <PageHeader
        title="My profile"
        description="Manage your account details and keep your sign-in secure."
      />
      <div className="grid max-w-4xl gap-5">
        <form
          onSubmit={handleSubmit}
          className="grid gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_8px_rgba(20,33,26,.03)] sm:p-6"
        >
          <div>
            <h2 className="text-base font-semibold">Profile details</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">This information is shown to your team.</p>
          </div>
          <label className="block text-sm font-medium">
            Name
            <Input className="mt-2" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Email address</p>
              <p className="mt-1.5 break-all text-sm font-medium">{profile?.email ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">Role</p>
              <p className="mt-1.5 text-sm font-medium">{profile?.roles?.join(", ") || "—"}</p>
            </div>
          </div>
          <div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save profile"}
            </Button>
          </div>
        </form>

        <form
          onSubmit={handlePasswordSubmit}
          className="grid gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_8px_rgba(20,33,26,.03)] sm:p-6"
        >
          <div>
            <h2 className="text-base font-semibold">Change password</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Enter your current password first. Use at least 8 characters and choose a password you do not use elsewhere.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium sm:col-span-2">
              Current password
              <Input
                className="mt-2"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
                minLength={8}
              />
            </label>
            <label className="block text-sm font-medium">
              New password
              <Input
                className="mt-2"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                minLength={8}
              />
            </label>
            <label className="block text-sm font-medium">
              Confirm new password
              <Input
                className="mt-2"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={8}
              />
            </label>
          </div>
          <div>
            <Button type="submit" disabled={changingPassword}>
              {changingPassword ? "Changing password..." : "Change password"}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
