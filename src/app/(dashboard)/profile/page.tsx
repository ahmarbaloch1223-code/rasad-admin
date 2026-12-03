import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <>
      <PageHeader
        title="My profile"
        description="Account security, preferences, and active sessions."
        actions={<Button>Save changes</Button>}
      />
      <section className="grid max-w-3xl gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div>
          <p className="text-xs text-[var(--muted)]">Name</p>
          <p className="mt-1 font-medium">Ahmed Khan</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Email</p>
          <p className="mt-1 font-medium">ahmed@rasad.pk</p>
        </div>
        <div>
          <p className="text-xs text-[var(--muted)]">Role</p>
          <p className="mt-1 font-medium">Super Admin</p>
        </div>
      </section>
    </>
  );
}
