"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Search } from "lucide-react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUiStore } from "@/store/ui-store";
import { navigationGroups } from "./navigation";

export function CommandPalette() {
  const router = useRouter();
  const { commandOpen, setCommandOpen } = useUiStore();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(!commandOpen);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [commandOpen, setCommandOpen]);

  return (
    <Dialog.Root open={commandOpen} onOpenChange={setCommandOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/30" />
        <Dialog.Content className="fixed top-[12vh] left-1/2 z-[71] w-[calc(100%-32px)] max-w-xl -translate-x-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] shadow-[0_20px_48px_rgba(20,33,26,.16)]">
          <Dialog.Title className="sr-only">Global search</Dialog.Title>
          <Dialog.Description className="sr-only">Search Rasad modules</Dialog.Description>
          <div className="flex h-14 items-center gap-3 border-b border-[var(--border)] px-4">
            <Search className="h-5 w-5 text-[var(--muted)]" />
            <input
              autoFocus
              className="h-full flex-1 bg-transparent text-sm outline-none"
              placeholder="Search modules..."
              aria-label="Search modules"
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2">
            {navigationGroups
              .flatMap((group) => group.items)
              .map((item) => (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    setCommandOpen(false);
                  }}
                  className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm hover:bg-black/[0.04]"
                >
                  <item.icon className="h-4 w-4 text-[var(--muted)]" />
                  {item.label}
                </button>
              ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
