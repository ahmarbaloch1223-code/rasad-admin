"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

type PaymentStatus = "PENDING" | "AUTHORIZED" | "PAID" | "FAILED" | "REFUNDED";
type PaymentMethod = "COD" | "WALLET" | "CARD";
type PaymentProvider = "MOCK" | "JAZZCASH" | "EASYPAISA" | "CARD";

interface PaymentRecord {
  _id: string;
  orderId: string | { _id?: string; number?: string; status?: string };
  userId:
    | string
    | { _id?: string; name?: string; businessName?: string; phone?: string };
  method: PaymentMethod;
  provider: PaymentProvider;
  providerReference?: string;
  amountPaisa: number;
  status: PaymentStatus;
  createdAt: string;
}

function orderLabel(order: PaymentRecord["orderId"]): string {
  if (typeof order === "string") return order;
  return order.number || order._id || "Order";
}

function customerLabel(user: PaymentRecord["userId"]): string {
  if (typeof user === "string") return user;
  return user.businessName || user.name || user.phone || user._id || "Customer";
}

function money(paisa: number): string {
  return `PKR ${(paisa / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function statusTone(status: PaymentStatus) {
  if (status === "PAID") return "success";
  if (status === "FAILED") return "danger";
  if (status === "PENDING" || status === "AUTHORIZED") return "warning";
  return "neutral";
}

const methodLabels: Record<PaymentMethod, string> = {
  COD: "Cash on delivery",
  WALLET: "Legacy wallet (disabled)",
  CARD: "Legacy card (disabled)",
};

export function PaymentsPage() {
  const paymentsQuery = useQuery({
    queryKey: ["admin-payments"],
    queryFn: () => apiRequest<PaymentRecord[]>("/admin/payments"),
  });

  const payments = paymentsQuery.data ?? [];
  const columns: ColumnDef<PaymentRecord>[] = [
    {
      id: "order",
      header: "Order",
      accessorFn: (payment) => orderLabel(payment.orderId),
    },
    {
      id: "customer",
      header: "Customer",
      accessorFn: (payment) => customerLabel(payment.userId),
    },
    {
      accessorKey: "method",
      header: "Method",
      cell: ({ row }) => methodLabels[row.original.method],
    },
    { accessorKey: "provider", header: "Provider" },
    {
      accessorKey: "amountPaisa",
      header: "Amount",
      cell: ({ row }) => money(row.original.amountPaisa),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge tone={statusTone(row.original.status)}>{row.original.status}</StatusBadge>
      ),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => dateLabel(row.original.createdAt),
    },
  ];

  return (
    <>
      <PageHeader
        title="Payments"
        description="Review cash-on-delivery payment records. Online and wallet payments are not enabled."
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadCsv(
                "payments.csv",
                [
                  "Order",
                  "Customer",
                  "Method",
                  "Provider",
                  "Provider reference",
                  "Amount PKR",
                  "Status",
                  "Created",
                ],
                payments.map((payment) => [
                  orderLabel(payment.orderId),
                  customerLabel(payment.userId),
                  methodLabels[payment.method],
                  payment.provider,
                  payment.providerReference ?? "",
                  payment.amountPaisa / 100,
                  payment.status,
                  payment.createdAt,
                ]),
              )
            }
            disabled={paymentsQuery.isPending || payments.length === 0}
          >
            Export CSV
          </Button>
        }
      />
      {paymentsQuery.isPending ? (
        <LoadingState label="Loading payments" />
      ) : paymentsQuery.error ? (
        <ErrorState
          title="Could not load payments"
          description={paymentsQuery.error.message}
          onRetry={() => void paymentsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={payments}
          searchablePlaceholder="Search order, customer, method, or provider"
        />
      )}
    </>
  );
}
