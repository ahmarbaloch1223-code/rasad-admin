"use client";

import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  ClipboardList,
  PackagePlus,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { apiRequest } from "@/lib/api-client";

interface DashboardSummary {
  periodDays: number;
  salesPaisa: number;
  orders: number;
  averageOrderPaisa: number;
  salesTrendPercent: number | null;
  lowStockCount: number;
}

function formatPaisa(value: number): string {
  return `PKR ${(value / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function formatToday(): string {
  return new Intl.DateTimeFormat("en-PK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

export function OverviewPage() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["admin-dashboard-summary"],
    queryFn: () => apiRequest<DashboardSummary>("/admin/reports/dashboard?days=30"),
  });

  return (
    <div className="space-y-7">
      <section className="relative overflow-hidden rounded-3xl bg-[var(--primary)] p-6 text-white shadow-[0_16px_40px_rgba(23,107,74,.16)] sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border-[36px] border-white/[0.07]" />
        <div className="pointer-events-none absolute -bottom-36 right-36 h-64 w-64 rounded-full border-[28px] border-white/[0.05]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white/70">{formatToday()}</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Your store at a glance</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
              A simple overview of sales, orders, and stock activity from the last 30 days.
            </p>
          </div>
          <Link
            href="/reports"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-[var(--primary)] transition hover:bg-white/90"
          >
            View reports <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {isPending ? (
        <LoadingState label="Loading dashboard summary" />
      ) : error ? (
        <ErrorState
          title="Could not load dashboard summary"
          description={error.message}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <section aria-label="Store performance" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Total orders",
                value: data.orders.toLocaleString("en-PK"),
                helper: "Orders placed in the last 30 days",
                Icon: ShoppingBag,
                iconClass: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
                trend: null,
              },
              {
                label: "Total sales",
                value: formatPaisa(data.salesPaisa),
                helper: "Sales in the last 30 days",
                Icon: CircleDollarSign,
                iconClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
                trend: data.salesTrendPercent,
              },
              {
                label: "Average order value",
                value: formatPaisa(data.averageOrderPaisa),
                helper: "Average amount per order",
                Icon: ClipboardList,
                iconClass: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
                trend: null,
              },
              {
                label: "Items low in stock",
                value: data.lowStockCount.toLocaleString("en-PK"),
                helper: data.lowStockCount > 0 ? "Review items that need restocking" : "Stock levels look good",
                Icon: Boxes,
                iconClass:
                  data.lowStockCount > 0
                    ? "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                    : "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
                trend: null,
              },
            ].map(({ label, value, helper, Icon, iconClass, trend }) => (
              <article
                key={label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_8px_rgba(20,33,26,.03)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_rgba(20,33,26,.07)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[var(--muted)]">{label}</p>
                    <p className="mt-4 text-2xl font-semibold tracking-tight sm:text-[27px]">{value}</p>
                  </div>
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${iconClass}`}>
                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                </div>
                <div className="mt-4 flex min-h-5 items-center gap-1.5 text-xs text-[var(--muted)]">
                  {trend !== null && trend !== undefined ? (
                    trend >= 0 ? (
                      <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5 text-rose-600" />
                    )
                  ) : null}
                  {trend === null || trend === undefined
                    ? helper
                    : `${Math.abs(trend)}% compared with the previous 30 days`}
                </div>
              </article>
            ))}
          </section>
        </>
      )}

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_8px_rgba(20,33,26,.03)] sm:p-6">
          <div>
            <h2 className="text-base font-semibold">What would you like to do?</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Jump straight to a common store task.</p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              { label: "Manage orders", detail: "Review and update customer orders", href: "/orders", Icon: ShoppingBag },
              { label: "Add a product", detail: "Add items to your online store", href: "/products", Icon: PackagePlus },
              { label: "Check stock", detail: "Review quantities and restocking", href: "/inventory", Icon: Boxes },
              { label: "View customers", detail: "Find customer accounts and details", href: "/customers", Icon: Users },
            ].map(({ label, detail, href, Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-3 rounded-xl border border-[var(--border)] p-3.5 transition hover:border-[var(--primary)]/30 hover:bg-[var(--primary)]/[0.03]"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--background)] text-[var(--primary)] transition group-hover:bg-[var(--primary)]/10">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{label}</span>
                  <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">{detail}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--primary)]" />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_2px_8px_rgba(20,33,26,.03)] sm:p-6">
          <div>
            <h2 className="text-base font-semibold">A few helpful tips</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Keep everyday tasks simple.</p>
          </div>
          <ul className="mt-5 space-y-4">
            {[
              {
                label: "Orders",
                detail: "Update an order as it moves from new to delivered.",
                href: "/orders",
                Icon: ShoppingBag,
              },
              {
                label: "Inventory",
                detail: "Keep product quantities up to date to avoid missed sales.",
                href: "/inventory",
                Icon: Boxes,
              },
              {
                label: "Reports",
                detail: "Compare sales and order activity over time.",
                href: "/reports",
                Icon: CircleDollarSign,
              },
            ].map(({ label, detail, href, Icon: TipIcon }) => {
              return (
                <li key={label} className="flex gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--background)] text-[var(--primary)]">
                    <TipIcon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-[var(--muted)]">{detail}</p>
                  </div>
                  <Link href={href} className="mt-1 text-[var(--muted)] hover:text-[var(--primary)]" aria-label={`Open ${label}`}>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
