"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

type DeliveryStatus =
  "ASSIGNED" | "PICKED_UP" | "OUT_FOR_DELIVERY" | "DELIVERED" | "FAILED" | "RETURNED";

interface BackendOrder {
  _id: string;
  number: string;
  userId: string | { _id?: string; name?: string; businessName?: string; phone?: string };
  status:
    "NEW" | "CONFIRMED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED";
  totalPaisa: number;
}

interface BackendDelivery {
  _id: string;
  orderId:
    | string
    | {
        _id: string;
        number: string;
        userId?: BackendOrder["userId"];
        status?: BackendOrder["status"];
        totalPaisa?: number;
      };
  riderId?: string | { _id: string; name: string; phone: string };
  status: DeliveryStatus;
}

interface BackendRider {
  _id: string;
  name: string;
  phone: string;
  zoneId?: string;
  status: "ACTIVE" | "INACTIVE" | "BLOCKED";
}

interface DeliveryRow {
  orderId: string;
  orderNumber: string;
  customer: string;
  orderStatus: BackendOrder["status"];
  riderId: string;
  riderName: string;
  deliveryStatus: DeliveryStatus | "UNASSIGNED";
  deliveryOrderId: string;
}

const deliveryLabels: Record<DeliveryStatus | "UNASSIGNED", string> = {
  ASSIGNED: "Assigned",
  PICKED_UP: "Picked up",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  FAILED: "Failed",
  RETURNED: "Returned",
  UNASSIGNED: "Unassigned",
};

function referenceId(value: BackendDelivery["riderId"] | BackendDelivery["orderId"]): string {
  if (typeof value === "string") return value;
  return value?._id ?? "";
}

function customerName(user: BackendOrder["userId"]): string {
  if (typeof user === "string") return user;
  return user.businessName || user.name || user.phone || user._id || "Customer";
}

function toRows(orders: BackendOrder[], deliveries: BackendDelivery[]): DeliveryRow[] {
  const deliveryByOrder = new Map(
    deliveries.map((delivery) => [referenceId(delivery.orderId), delivery]),
  );
  return orders.map((order) => {
    const delivery = deliveryByOrder.get(order._id);
    const rider = delivery?.riderId;
    return {
      orderId: order._id,
      orderNumber: order.number,
      customer: customerName(order.userId),
      orderStatus: order.status,
      riderId: rider ? referenceId(rider) : "",
      riderName:
        rider && typeof rider !== "string" ? `${rider.name} (${rider.phone})` : "Unassigned",
      deliveryStatus: delivery?.status ?? "UNASSIGNED",
      deliveryOrderId: order._id,
    };
  });
}

function statusTone(status: DeliveryRow["deliveryStatus"]) {
  if (status === "DELIVERED") return "success";
  if (status === "FAILED" || status === "RETURNED") return "danger";
  if (status === "UNASSIGNED") return "warning";
  return "info";
}

function availableStatuses(status: DeliveryStatus): DeliveryStatus[] {
  switch (status) {
    case "ASSIGNED":
      return ["PICKED_UP", "FAILED", "RETURNED"];
    case "PICKED_UP":
      return ["OUT_FOR_DELIVERY", "FAILED", "RETURNED"];
    case "OUT_FOR_DELIVERY":
      return ["DELIVERED", "FAILED", "RETURNED"];
    case "DELIVERED":
      return ["RETURNED"];
    case "FAILED":
    case "RETURNED":
      return [];
  }
}

export function DeliveriesPage() {
  const queryClient = useQueryClient();
  const [assignmentTarget, setAssignmentTarget] = useState<DeliveryRow | null>(null);
  const [selectedRiderId, setSelectedRiderId] = useState("");
  const [nextStatuses, setNextStatuses] = useState<Record<string, DeliveryStatus>>({});

  const deliveriesQuery = useQuery({
    queryKey: ["admin-delivery-management"],
    queryFn: async () => {
      const [orders, deliveries] = await Promise.all([
        apiRequest<BackendOrder[]>("/admin/orders"),
        apiRequest<BackendDelivery[]>("/admin/deliveries"),
      ]);
      return toRows(orders, deliveries);
    },
  });

  const ridersQuery = useQuery({
    queryKey: ["admin-riders-options"],
    enabled: assignmentTarget !== null,
    queryFn: () => apiRequest<BackendRider[]>("/admin/riders"),
  });

  const assignMutation = useMutation({
    mutationFn: (input: { orderId: string; riderId: string }) =>
      apiRequest(`/admin/deliveries/${input.orderId}/assign`, {
        method: "POST",
        body: JSON.stringify({ riderId: input.riderId }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-delivery-management"] });
      toast.success("Rider assigned");
      setAssignmentTarget(null);
      setSelectedRiderId("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to assign rider");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (input: { orderId: string; status: DeliveryStatus }) =>
      apiRequest(`/admin/deliveries/${input.orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-delivery-management"] });
      toast.success(`Delivery marked ${deliveryLabels[variables.status].toLowerCase()}`);
      setNextStatuses((current) => {
        const updated = { ...current };
        delete updated[variables.orderId];
        return updated;
      });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to update delivery status");
    },
  });

  const rows = deliveriesQuery.data ?? [];
  const columns: ColumnDef<DeliveryRow, unknown>[] = [
    { accessorKey: "orderNumber", header: "Order" },
    { accessorKey: "customer", header: "Customer" },
    {
      accessorKey: "riderName",
      header: "Rider",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span>{row.original.riderName}</span>
          {row.original.orderStatus !== "CANCELLED" &&
          row.original.orderStatus !== "RETURNED" &&
          row.original.orderStatus !== "DELIVERED" ? (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                setSelectedRiderId(row.original.riderId);
                setAssignmentTarget(row.original);
              }}
            >
              {row.original.riderId ? "Reassign" : "Assign"}
            </Button>
          ) : null}
        </div>
      ),
    },
    {
      accessorKey: "deliveryStatus",
      header: "Delivery status",
      cell: ({ row }) => (
        <StatusBadge tone={statusTone(row.original.deliveryStatus)}>
          {deliveryLabels[row.original.deliveryStatus]}
        </StatusBadge>
      ),
    },
    {
      id: "statusAction",
      header: "Update status",
      cell: ({ row }) => {
        const { orderId, deliveryStatus } = row.original;
        if (deliveryStatus === "UNASSIGNED" || !availableStatuses(deliveryStatus).length) {
          return "—";
        }
        const choices = availableStatuses(deliveryStatus);
        const selected = nextStatuses[orderId] ?? choices[0];
        return (
          <div className="flex items-center gap-2">
            <select
              className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-sm"
              value={selected}
              onChange={(event) =>
                setNextStatuses((current) => ({
                  ...current,
                  [orderId]: event.target.value as DeliveryStatus,
                }))
              }
              aria-label={`Next status for ${row.original.orderNumber}`}
            >
              {choices.map((choice) => (
                <option key={choice} value={choice}>
                  {deliveryLabels[choice]}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={statusMutation.isPending}
              onClick={() => statusMutation.mutate({ orderId, status: selected })}
            >
              Save
            </Button>
          </div>
        );
      },
    },
  ];

  const handleExport = () =>
    downloadCsv(
      "deliveries.csv",
      ["Order", "Customer", "Rider", "Delivery status"],
      rows.map((row) => [
        row.orderNumber,
        row.customer,
        row.riderName,
        deliveryLabels[row.deliveryStatus],
      ]),
    );

  return (
    <>
      <PageHeader
        title="Deliveries"
        description="Assign riders and track delivery progress."
        actions={
          <Button
            variant="secondary"
            onClick={handleExport}
            disabled={deliveriesQuery.isPending || rows.length === 0}
          >
            Export CSV
          </Button>
        }
      />
      {deliveriesQuery.isPending ? (
        <LoadingState label="Loading deliveries" />
      ) : deliveriesQuery.error ? (
        <ErrorState
          title="Could not load deliveries"
          description={deliveriesQuery.error.message}
          onRetry={() => void deliveriesQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          searchablePlaceholder="Search order, customer, or rider"
        />
      )}
      <Dialog.Root
        open={assignmentTarget !== null}
        onOpenChange={(open) => {
          if (!open) setAssignmentTarget(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">Assign delivery rider</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              {assignmentTarget
                ? `Choose an active rider for order ${assignmentTarget.orderNumber}.`
                : "Choose an active rider for this order."}
            </Dialog.Description>
            {ridersQuery.isPending ? (
              <p className="mt-5 text-sm text-[var(--muted)]">Loading available riders...</p>
            ) : ridersQuery.error ? (
              <div className="mt-5 space-y-3">
                <p className="text-sm text-[var(--danger)]">{ridersQuery.error.message}</p>
                <Button variant="secondary" onClick={() => void ridersQuery.refetch()}>
                  Retry
                </Button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <label className="block space-y-1.5 text-sm">
                  <span>Active rider</span>
                  <select
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={selectedRiderId}
                    onChange={(event) => setSelectedRiderId(event.target.value)}
                  >
                    <option value="">Select rider</option>
                    {(ridersQuery.data ?? [])
                      .filter((rider) => rider.status === "ACTIVE")
                      .map((rider) => (
                        <option key={rider._id} value={rider._id}>
                          {rider.name} • {rider.phone}
                          {rider.zoneId ? ` • ${rider.zoneId}` : ""}
                        </option>
                      ))}
                  </select>
                </label>
                {!ridersQuery.data?.some((rider) => rider.status === "ACTIVE") ? (
                  <p className="text-sm text-[var(--muted)]">No active riders are available.</p>
                ) : null}
                <div className="flex justify-end gap-2">
                  <Dialog.Close asChild>
                    <Button type="button" variant="secondary">
                      Cancel
                    </Button>
                  </Dialog.Close>
                  <Button
                    type="button"
                    disabled={!selectedRiderId || assignMutation.isPending}
                    onClick={() => {
                      if (assignmentTarget && selectedRiderId) {
                        assignMutation.mutate({
                          orderId: assignmentTarget.orderId,
                          riderId: selectedRiderId,
                        });
                      }
                    }}
                  >
                    {assignMutation.isPending ? "Assigning..." : "Assign rider"}
                  </Button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
