"use client";

import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { orderColumns, orders, type OrderStatus } from "@/mocks/fixtures/orders";

const tabs: Array<"All" | OrderStatus> = [
  "All",
  "New",
  "Confirmed",
  "Packing",
  "Out for delivery",
  "Delivered",
  "Cancelled",
  "Returned",
];

export function OrdersPage() {
  return (
    <>
      <PageHeader
        title="Orders"
        description="Review, confirm, and assign customer orders."
        actions={
          <>
            <Button variant="secondary">Export CSV</Button>
            <Button>New order</Button>
          </>
        }
      />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className="h-9 shrink-0 rounded-lg border border-[var(--border)] px-3 text-sm hover:bg-[var(--surface)]"
          >
            {tab}
          </button>
        ))}
      </div>
      <DataTable
        columns={orderColumns}
        data={orders}
        searchablePlaceholder="Search order or customer"
      />
    </>
  );
}
