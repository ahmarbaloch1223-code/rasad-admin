"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { SkipLink } from "@/components/common/skip-link";
import { CommandPalette } from "@/components/layout/command-palette";
import { useUiStore } from "@/store/ui-store";
import { useAuthStore } from "@/store/auth-store";

interface DashboardShellProps {
  children: ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const router = useRouter();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUiStore();
  const { authenticated, initializing, initialize } = useAuthStore();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (!initializing && !authenticated) router.replace("/login");
  }, [authenticated, initializing, router]);

  if (initializing) {
    return <div className="grid h-screen place-items-center text-sm text-[var(--muted)]">Loading session...</div>;
  }
  if (!authenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <SkipLink />
      <CommandPalette />
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close navigation overlay"
          />
          <div className="absolute inset-y-0 start-0 w-[248px] shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Sidebar mobile />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8" tabIndex={-1}>
          <div className="mx-auto w-full max-w-[1600px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
