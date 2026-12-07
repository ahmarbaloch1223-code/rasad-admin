"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";

interface DashboardSummary {
  periodDays: number;
  salesPaisa: number;
  orders: number;
  averageOrderPaisa: number;
  previousSalesPaisa: number;
  salesTrendPercent: number | null;
  lowStockCount: number;
}

interface SalesDay {
  _id: string;
  salesPaisa: number;
  orders: number;
}

interface OrderStatusSummary {
  _id: string;
  count: number;
  totalPaisa: number;
}

interface TopProduct {
  _id: string;
  name: string;
  quantity: number;
  revenuePaisa: number;
}

interface InventoryReference {
  _id?: string;
  name?: string;
  sku?: string;
  city?: string;
}

interface LowStockItem {
  _id: string;
  productId: string | InventoryReference;
  warehouseId: string | InventoryReference;
  onHand: number;
  reserved: number;
  lowStockThreshold: number;
}

interface ReportData {
  summary: DashboardSummary;
  sales: SalesDay[];
  orderStatuses: OrderStatusSummary[];
  topProducts: TopProduct[];
  lowStock: LowStockItem[];
}

const periods = [7, 30, 90, 365] as const;

function formatPaisa(value: number): string {
  return `PKR ${(value / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function referenceName(value: string | InventoryReference): string {
  if (typeof value === "string") return value;
  return value.name || value.sku || value._id || "—";
}

function lowStockTone(item: LowStockItem) {
  const available = item.onHand - item.reserved;
  return available <= 0 ? "danger" : available <= item.lowStockThreshold / 2 ? "warning" : "info";
}

function dateLabel(value: string): string {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function periodLabel(days: number): string {
  return days === 365 ? "Last 365 days" : `Last ${days} days`;
}

function orderStatusLabel(status: string): string {
  return status.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function ReportsPage() {
  const [days, setDays] = useState<(typeof periods)[number]>(30);
  const reportQuery = useQuery({
    queryKey: ["admin-reports", days],
    queryFn: async (): Promise<ReportData> => {
      const [summary, sales, orderStatuses, topProducts, lowStock] = await Promise.all([
        apiRequest<DashboardSummary>(`/admin/reports/dashboard?days=${days}`),
        apiRequest<SalesDay[]>(`/admin/reports/sales?days=${days}`),
        apiRequest<OrderStatusSummary[]>("/admin/reports/orders"),
        apiRequest<TopProduct[]>("/admin/reports/products"),
        apiRequest<LowStockItem[]>("/admin/reports/low-stock"),
      ]);
      return { summary, sales, orderStatuses, topProducts, lowStock };
    },
  });

  const data = reportQuery.data;
  const lowStockColumns: ColumnDef<LowStockItem>[] = [
    {
      id: "product",
      header: "Product",
      accessorFn: (item) => referenceName(item.productId),
    },
    {
      id: "warehouse",
      header: "Warehouse",
      accessorFn: (item) => referenceName(item.warehouseId),
    },
    {
      id: "available",
      header: "Available",
      accessorFn: (item) => item.onHand - item.reserved,
    },
    {
      accessorKey: "lowStockThreshold",
      header: "Threshold",
    },
    {
      id: "status",
      header: "Stock status",
      cell: ({ row }) => {
        const available = row.original.onHand - row.original.reserved;
        return (
          <StatusBadge tone={lowStockTone(row.original)}>
            {available <= 0 ? "Out of stock" : "Low stock"}
          </StatusBadge>
        );
      },
    },
  ];

  if (reportQuery.isPending) return <LoadingState label="Loading reports" />;
  if (reportQuery.error || !data) {
    return (
      <>
        <PageHeader
          title="Reports"
          description="Review sales trends, order status, product performance, and low stock."
        />
        <ErrorState
          title="Could not load reports"
          description={reportQuery.error?.message}
          onRetry={() => void reportQuery.refetch()}
        />
      </>
    );
  }

  const trendText =
    data.summary.salesTrendPercent === null
      ? "No previous-period comparison"
      : `${data.summary.salesTrendPercent > 0 ? "+" : ""}${data.summary.salesTrendPercent}% vs previous period`;

  return (
    <>
      <PageHeader
        title="Reports"
        description="Review sales trends, order status, product performance, and low stock."
        actions={
          <select
            aria-label="Report period"
            className="h-10 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
            value={days}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (periods.includes(value as (typeof periods)[number])) {
                setDays(value as (typeof periods)[number]);
              }
            }}
          >
            {periods.map((period) => (
              <option key={period} value={period}>{periodLabel(period)}</option>
            ))}
          </select>
        }
      />
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Sales", formatPaisa(data.summary.salesPaisa), trendText],
          ["Orders", data.summary.orders.toLocaleString("en-PK"), periodLabel(days)],
          ["Average order", formatPaisa(data.summary.averageOrderPaisa), "Selected period"],
          ["Low stock", data.summary.lowStockCount.toLocaleString("en-PK"), "At or below threshold"],
        ].map(([label, value, help]) => (
          <article
            key={label}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(20,33,26,.05)]"
          >
            <p className="text-sm text-[var(--muted)]">{label}</p>
            <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
            <p className="mt-2 text-xs text-[var(--muted)]">{help}</p>
          </article>
        ))}
      </section>
      <section className="mt-6 grid gap-5 xl:grid-cols-2">
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Daily sales</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">{periodLabel(days)} • PKR</p>
            </div>
            <button
              type="button"
              className="text-xs font-medium text-[var(--primary)] hover:underline"
              onClick={() =>
                downloadCsv(
                  `sales-${days}-days.csv`,
                  ["Date", "Sales PKR", "Orders"],
                  data.sales.map((day) => [day._id, day.salesPaisa / 100, day.orders]),
                )
              }
              disabled={data.sales.length === 0}
            >
              Export
            </button>
          </div>
          {data.sales.length === 0 ? (
            <p className="flex h-64 items-center justify-center text-sm text-[var(--muted)]">
              No sales in this period.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={data.sales} margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="_id"
                  tickFormatter={dateLabel}
                  minTickGap={24}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <YAxis
                  tickFormatter={(value: number) => (value / 100).toLocaleString("en-PK")}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                  width={72}
                />
                <Tooltip
                  labelFormatter={(label) => dateLabel(String(label))}
                  formatter={(value, name) =>
                    name === "Sales"
                      ? [formatPaisa(Number(value)), name]
                      : [Number(value), "Orders"]
                  }
                />
                <Line
                  type="monotone"
                  dataKey="salesPaisa"
                  name="Sales"
                  stroke="#238B57"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </article>
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4">
            <h2 className="font-semibold">Orders by status</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">All recorded orders</p>
          </div>
          {data.orderStatuses.length === 0 ? (
            <p className="flex h-64 items-center justify-center text-sm text-[var(--muted)]">
              No orders to summarize.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={data.orderStatuses}
                layout="vertical"
                margin={{ top: 8, right: 16, bottom: 8, left: 12 }}
              >
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis
                  type="category"
                  dataKey="_id"
                  width={112}
                  tickFormatter={orderStatusLabel}
                  tick={{ fontSize: 11, fill: "var(--muted)" }}
                />
                <Tooltip
                  labelFormatter={(label) => orderStatusLabel(String(label))}
                  formatter={(value) => [Number(value), "Orders"]}
                />
                <Bar dataKey="count" name="Orders" fill="#238B57" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </article>
      </section>
      <section className="mt-6 grid gap-5 xl:grid-cols-2">
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Top products</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">Ranked by item revenue</p>
            </div>
            <button
              type="button"
              className="text-xs font-medium text-[var(--primary)] hover:underline"
              onClick={() =>
                downloadCsv(
                  "top-products.csv",
                  ["Product", "Quantity sold", "Revenue PKR"],
                  data.topProducts.map((product) => [
                    product.name,
                    product.quantity,
                    product.revenuePaisa / 100,
                  ]),
                )
              }
              disabled={data.topProducts.length === 0}
            >
              Export
            </button>
          </div>
          {data.topProducts.length === 0 ? (
            <p className="py-12 text-center text-sm text-[var(--muted)]">No product sales recorded.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-[var(--muted)]">
                  <tr>
                    <th className="pb-3 font-medium">Product</th>
                    <th className="pb-3 text-right font-medium">Qty</th>
                    <th className="pb-3 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topProducts.map((product) => (
                    <tr key={product._id} className="border-t border-[var(--border)]">
                      <td className="py-3">{product.name || product._id}</td>
                      <td className="py-3 text-right">{product.quantity.toLocaleString("en-PK")}</td>
                      <td className="py-3 text-right">{formatPaisa(product.revenuePaisa)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
        <article className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Low stock</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Available stock at or below threshold
              </p>
            </div>
            <button
              type="button"
              className="text-xs font-medium text-[var(--primary)] hover:underline"
              onClick={() =>
                downloadCsv(
                  "low-stock.csv",
                  ["Product", "Warehouse", "On hand", "Reserved", "Available", "Threshold"],
                  data.lowStock.map((item) => [
                    referenceName(item.productId),
                    referenceName(item.warehouseId),
                    item.onHand,
                    item.reserved,
                    item.onHand - item.reserved,
                    item.lowStockThreshold,
                  ]),
                )
              }
              disabled={data.lowStock.length === 0}
            >
              Export
            </button>
          </div>
          <DataTable
            columns={lowStockColumns}
            data={data.lowStock}
            searchablePlaceholder="Search products or warehouses"
          />
        </article>
      </section>
    </>
  );
}
