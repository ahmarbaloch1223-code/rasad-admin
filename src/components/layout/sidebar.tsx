"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, X } from "lucide-react";
import { APP_NAME } from "@/constants";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/store/ui-store";
import { navigationGroups } from "./navigation";

interface SidebarProps {
  mobile?: boolean;
}

export function Sidebar({ mobile = false }: SidebarProps) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar, setMobileSidebarOpen } = useUiStore();
  const collapsed = sidebarCollapsed && !mobile;

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-e border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-[248px]",
      )}
    >
      <div className="flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3" aria-label="Rasad dashboard home">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[var(--primary)] text-sm font-bold text-[var(--primary-foreground)]">
            R
          </span>
          {!collapsed ? <span className="font-semibold tracking-tight">{APP_NAME}</span> : null}
        </Link>
        {mobile ? (
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="grid h-9 w-9 place-items-center rounded-lg hover:bg-black/[0.04]"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            className="grid h-8 w-8 place-items-center rounded-md text-[var(--muted)] hover:bg-black/[0.04]"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <ChevronLeft
              className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")}
            />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Main navigation">
        {navigationGroups.map((group) => (
          <div key={group.label} className="mt-4">
            {!collapsed ? (
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-[0.08em] text-[var(--muted)] uppercase">
                {group.label}
              </p>
            ) : null}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    onClick={() => mobile && setMobileSidebarOpen(false)}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                      active
                        ? "bg-[var(--primary)]/10 font-medium text-[var(--primary)]"
                        : "text-[var(--muted)] hover:bg-black/[0.03] hover:text-[var(--foreground)] dark:hover:bg-white/[0.04]",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                    {!collapsed ? <span className="flex-1">{item.label}</span> : null}
                    {!collapsed && item.badge ? (
                      <span className="rounded-full bg-[var(--accent)]/12 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                        {item.badge}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--border)] p-3">
        <button
          type="button"
          className={cn(
            "flex h-12 w-full items-center gap-3 rounded-lg px-2 text-start hover:bg-black/[0.03]",
            collapsed && "justify-center px-0",
          )}
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E7EEE9] text-xs font-semibold text-[var(--primary)]">
            AK
          </span>
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">Ahmed Khan</span>
              <span className="block truncate text-xs text-[var(--muted)]">Super Admin</span>
            </span>
          ) : null}
        </button>
      </div>
    </aside>
  );
}
