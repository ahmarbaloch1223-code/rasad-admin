import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { UrlFilterInput } from "@/components/common/url-filter-input";

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="Today’s operating snapshot across orders and inventory."
        actions={<StatusBadge tone="success">All systems normal</StatusBadge>}
      />
      <div className="mb-4 max-w-md">
        <UrlFilterInput placeholder="Search dashboard records" />
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Today’s orders", "148", "+12.4%"],
          ["Revenue", "PKR 384,200", "+8.1%"],
          ["Pending orders", "12", "Needs attention"],
          ["Low stock", "8", "Across 3 warehouses"],
        ].map((item) => (
          <article
            key={item[0]}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(20,33,26,.05)]"
          >
            <p className="text-sm text-[var(--muted)]">{item[0]}</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{item[1]}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{item[2]}</p>
          </article>
        ))}
      </section>
    </>
  );
}
