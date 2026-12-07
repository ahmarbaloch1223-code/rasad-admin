import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/common/empty-state";

export const instant = false;

export default function GalleryPage() {
  return (
    <>
      <PageHeader title="Component gallery" description="Development-only primitives and states." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="mb-4 font-semibold">Actions and fields</h2>
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
          </div>
          <Input className="mt-4" placeholder="Search inventory" />
          <div className="mt-4 flex flex-wrap gap-2">
            <StatusBadge tone="success">Delivered</StatusBadge>
            <StatusBadge tone="warning">Low stock</StatusBadge>
            <StatusBadge tone="danger">Cancelled</StatusBadge>
            <StatusBadge tone="info">Packing</StatusBadge>
          </div>
        </section>
        <EmptyState
          title="No orders found"
          description="Try changing the filters or create a new order."
          action={<Button>New order</Button>}
        />
      </div>
    </>
  );
}
