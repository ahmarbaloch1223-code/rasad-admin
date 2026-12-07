"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { orderColumns, type OrderRow, type OrderStatus } from "@/mocks/fixtures/orders";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";
import type { ColumnDef } from "@tanstack/react-table";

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

interface BackendOrder {
  _id: string;
  number: string;
  userId: string | { _id?: string; name?: string; businessName?: string; phone?: string };
  addressSnapshot?: { city?: string; cityName?: string };
  items: Array<{ quantity: number }>;
  totalPaisa: number;
  paymentMethod: "COD" | "WALLET" | "CARD";
  status:
    "NEW" | "CONFIRMED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED";
}

const statusLabels: Record<BackendOrder["status"], OrderStatus> = {
  NEW: "New",
  CONFIRMED: "Confirmed",
  PACKING: "Packing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

const nextStatuses: Record<BackendOrder["status"], BackendOrder["status"] | null> = {
  NEW: "CONFIRMED",
  CONFIRMED: "PACKING",
  PACKING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
  DELIVERED: "RETURNED",
  CANCELLED: null,
  RETURNED: null,
};

function toOrderRow(order: BackendOrder): OrderRow {
  const customer =
    typeof order.userId === "string"
      ? order.userId
      : order.userId.businessName ||
        order.userId.name ||
        order.userId.phone ||
        order.userId._id ||
        "Customer";
  return {
    id: order.number,
    recordId: order._id,
    backendStatus: order.status,
    customer,
    city: order.addressSnapshot?.city ?? order.addressSnapshot?.cityName ?? "—",
    items: order.items.reduce((count, item) => count + item.quantity, 0),
    total: order.totalPaisa / 100,
    payment:
      order.paymentMethod === "WALLET" ? "Wallet" : order.paymentMethod === "CARD" ? "Card" : "COD",
    status: statusLabels[order.status],
  };
}

export function OrdersPage() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("All");
  const [cancelOrder, setCancelOrder] = useState<OrderRow | null>(null);
  const queryClient = useQueryClient();
  const {
    data = [],
    error,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => (await apiRequest<BackendOrder[]>("/admin/orders")).map(toOrderRow),
  });
  const updateMutation = useMutation({
    mutationFn: async (input: {
      order: OrderRow;
      status: BackendOrder["status"] | "CANCELLED";
    }) => {
      if (!input.order.recordId) throw new Error("Order record ID is missing");
      if (input.status === "CANCELLED") {
        return apiRequest(`/admin/orders/${input.order.recordId}/cancel`, { method: "POST" });
      }
      return apiRequest(`/admin/orders/${input.order.recordId}/transition`, {
        method: "POST",
        body: JSON.stringify({ status: input.status }),
      });
    },
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success(`Order ${variables.order.id} updated`);
      setCancelOrder(null);
    },
    onError: (updateError) => {
      toast.error(updateError instanceof Error ? updateError.message : "Unable to update order");
    },
  });
  const visibleOrders =
    activeTab === "All" ? data : data.filter((order) => order.status === activeTab);
  const columns: ColumnDef<OrderRow, unknown>[] = [
    ...orderColumns,
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const order = row.original;
        const nextStatus = order.backendStatus ? nextStatuses[order.backendStatus] : null;
        const canCancel = ["NEW", "CONFIRMED", "PACKING", "OUT_FOR_DELIVERY"].includes(
          order.backendStatus ?? "",
        );
        if (!order.recordId) return "—";
        return (
          <div className="flex items-center gap-2">
            {nextStatus ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate({ order, status: nextStatus })}
              >
                {statusLabels[nextStatus]}
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                size="sm"
                variant="danger"
                disabled={updateMutation.isPending}
                onClick={() => setCancelOrder(order)}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        );
      },
    },
  ];

  const handleExport = () => {
    downloadCsv(
      "orders.csv",
      ["Order", "Customer", "City", "Items", "Total PKR", "Payment", "Status"],
      visibleOrders.map((order) => [
        order.id,
        order.customer,
        order.city,
        order.items,
        order.total,
        order.payment,
        order.status,
      ]),
    );
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description="Review, confirm, and assign customer orders."
        actions={
          <Button
            variant="secondary"
            onClick={handleExport}
            disabled={isPending || !visibleOrders.length}
          >
            Export CSV
          </Button>
        }
      />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={activeTab === tab}
            className={`h-9 shrink-0 rounded-lg border px-3 text-sm hover:bg-[var(--surface)] ${
              activeTab === tab
                ? "border-[var(--primary)] bg-[var(--surface)]"
                : "border-[var(--border)]"
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {isPending ? (
        <LoadingState label="Loading orders" />
      ) : error ? (
        <ErrorState
          title="Could not load orders"
          description={error.message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={visibleOrders}
          searchablePlaceholder="Search order or customer"
        />
      )}
      <ConfirmDialog
        open={cancelOrder !== null}
        title="Cancel this order?"
        description={
          cancelOrder
            ? `Order ${cancelOrder.id} will be cancelled. This action cannot be undone.`
            : ""
        }
        confirmLabel={updateMutation.isPending ? "Cancelling..." : "Cancel order"}
        onOpenChange={(open) => {
          if (!open) setCancelOrder(null);
        }}
        onConfirm={() => {
          if (cancelOrder) updateMutation.mutate({ order: cancelOrder, status: "CANCELLED" });
        }}
      />
    </>
  );
}
