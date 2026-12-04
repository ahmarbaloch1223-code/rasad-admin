"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useTheme } from "next-themes";
import { Bell, Check, Languages, Menu, Monitor, Moon, Search, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/store/ui-store";
import { useAuthStore } from "@/store/auth-store";

export function Topbar() {
  const router = useRouter();
  const { setTheme, theme } = useTheme();
  const profile = useAuthStore((state) => state.profile);
  const logout = useAuthStore((state) => state.logout);
  const { setMobileSidebarOpen, setCommandOpen } = useUiStore();

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 lg:px-6">
      <button
        type="button"
        onClick={() => setMobileSidebarOpen(true)}
        className="grid h-10 w-10 place-items-center rounded-lg border border-[var(--border)] lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex h-10 max-w-md flex-1 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-start text-sm text-[var(--muted)] sm:flex"
        aria-label="Open global search"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden flex-1 sm:block">Search orders, products, customers...</span>
        <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[11px] md:block">
          Ctrl K
        </kbd>
      </button>

      <div className="ms-auto flex items-center gap-1">
        <button
          type="button"
          className="relative grid h-10 w-10 place-items-center rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
          aria-label="Notifications"
        >
          <Bell className="h-[19px] w-[19px]" />
          <span className="absolute end-2 top-2 h-2 w-2 rounded-full border-2 border-[var(--surface)] bg-[var(--accent)]" />
        </button>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
              aria-label="Change theme"
            >
              {theme === "dark" ? (
                <Moon className="h-[19px] w-[19px]" />
              ) : (
                <Sun className="h-[19px] w-[19px]" />
              )}
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 min-w-40 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1 shadow-[0_8px_24px_rgba(20,33,26,.10)]"
            >
              {[
                { value: "light", label: "Light", icon: Sun },
                { value: "dark", label: "Dark", icon: Moon },
                { value: "system", label: "System", icon: Monitor },
              ].map((item) => (
                <DropdownMenu.Item
                  key={item.value}
                  onSelect={() => setTheme(item.value)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none hover:bg-black/[0.04]"
                >
                  <item.icon className="h-4 w-4" />
                  <span className="flex-1">{item.label}</span>
                  {theme === item.value ? <Check className="h-4 w-4" /> : null}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
          aria-label="Change language"
        >
          <Languages className="h-[19px] w-[19px]" />
        </button>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="ms-1 grid h-9 w-9 place-items-center rounded-full bg-[#E7EEE9] text-xs font-semibold text-[var(--primary)]"
              aria-label="Open profile menu"
            >
              {(profile?.name ?? "RA")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()} 
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 min-w-48 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] p-1 shadow-[0_8px_24px_rgba(20,33,26,.10)]"
            >
              <div className="border-b border-[var(--border)] px-3 py-2">
                <p className="text-sm font-medium">{profile?.name ?? "Rasad Staff"}</p>
                <p className="text-xs text-[var(--muted)]">{profile?.email ?? ""}</p>
              </div>
              <DropdownMenu.Item onSelect={() => router.push("/profile")} className="mt-1 cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:bg-black/[0.04]">
                My account
              </DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => void logout().then(() => router.replace("/login"))} className="cursor-pointer rounded-md px-3 py-2 text-sm outline-none hover:bg-black/[0.04]">
                Sign out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
