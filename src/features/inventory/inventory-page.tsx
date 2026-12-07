"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { InventoryAdjustmentDialog } from "@/features/common/inventory-adjustment-dialog";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

interface InventoryReference {
  _id: string;
  name: string;
  sku?: string;
  city?: string;
}

interface InventoryRecord {
  _id: string;
  warehouseId: string | InventoryReference;
  productId: string | InventoryReference;
  onHand: number;
  reserved: number;
  lowStockThreshold: number;
}

function referenceId(value: string | InventoryReference): string {
  return typeof value === "string" ? value : value._id;
}

function referenceName(value: string | InventoryReference): string {
  if (typeof value === "string") return value;
  return [value.name, value.city].filter(Boolean).join(" • ");
}

function available(record: InventoryRecord): number {
  return record.onHand - record.reserved;
}

function stockStatus(record: InventoryRecord): { label: string; tone: "danger" | "warning" | "success" } {
  const count = available(record);
  if (count <= 0) return { label: "Out of stock", tone: "danger" };
  if (count <= record.lowStockThreshold) return { label: "Low stock", tone: "warning" };
  return { label: "In stock", tone: "success" };
}

export function InventoryPage() {
  const queryClient = useQueryClient();
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [thresholdTarget, setThresholdTarget] = useState<InventoryRecord | null>(null);
  const [threshold, setThreshold] = useState("");

  const inventoryQuery = useQuery({
    queryKey: ["admin-module", "inventory"],
    queryFn: () => apiRequest<InventoryRecord[]>("/admin/inventory"),
  });

  const thresholdMutation = useMutation({
    mutationFn: () => {
      if (!thresholdTarget) throw new Error("Select an inventory record first.");
      const parsed = Number(threshold);
      if (!Number.isSafeInteger(parsed) || parsed < 0) {
        throw new Error("Threshold must be a non-negative whole number.");
      }
      return apiRequest<InventoryRecord>("/admin/inventory/threshold", {
        method: "PATCH",
        body: JSON.stringify({
          warehouseId: referenceId(thresholdTarget.warehouseId),
          productId: referenceId(thresholdTarget.productId),
          threshold: parsed,
        }),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-module", "inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-summary"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-reports"] }),
      ]);
      toast.success("Low-stock threshold updated");
      setThresholdTarget(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to update threshold");
    },
  });

  const openThresholdEditor = (record: InventoryRecord) => {
    setThresholdTarget(record);
    setThreshold(String(record.lowStockThreshold));
  };

  const inventory = inventoryQuery.data ?? [];
  const columns: ColumnDef<InventoryRecord>[] = [
    {
      id: "product",
      header: "Product",
      accessorFn: (record) => referenceName(record.productId),
    },
    {
      id: "warehouse",
      header: "Warehouse",
      accessorFn: (record) => referenceName(record.warehouseId),
    },
    { accessorKey: "onHand", header: "On hand" },
    { accessorKey: "reserved", header: "Reserved" },
    {
      id: "available",
      header: "Available",
      accessorFn: available,
    },
    { accessorKey: "lowStockThreshold", header: "Low-stock threshold" },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = stockStatus(row.original);
        return <StatusBadge tone={status.tone}>{status.label}</StatusBadge>;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => openThresholdEditor(row.original)}
        >
          Set threshold
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Monitor stock by product and warehouse, adjust quantities, and configure low-stock thresholds."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "inventory.csv",
                  ["Product", "Warehouse", "On hand", "Reserved", "Available", "Threshold", "Status"],
                  inventory.map((record) => [
                    referenceName(record.productId),
                    referenceName(record.warehouseId),
                    record.onHand,
                    record.reserved,
                    available(record),
                    record.lowStockThreshold,
                    stockStatus(record).label,
                  ]),
                )
              }
              disabled={inventoryQuery.isPending || inventory.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={() => setAdjustmentOpen(true)}>Adjust stock</Button>
          </div>
        }
      />
      {inventoryQuery.isPending ? (
        <LoadingState label="Loading inventory" />
      ) : inventoryQuery.error ? (
        <ErrorState
          title="Could not load inventory"
          description={inventoryQuery.error.message}
          onRetry={() => void inventoryQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={inventory}
          searchablePlaceholder="Search products or warehouses"
        />
      )}
      <InventoryAdjustmentDialog open={adjustmentOpen} onOpenChange={setAdjustmentOpen} />
      <Dialog.Root
        open={thresholdTarget !== null}
        onOpenChange={(open) => {
          if (!open && !thresholdMutation.isPending) setThresholdTarget(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">Set low-stock threshold</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              {thresholdTarget
                ? `${referenceName(thresholdTarget.productId)} at ${referenceName(thresholdTarget.warehouseId)}`
                : ""}
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                thresholdMutation.mutate();
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Alert when available stock is at or below</span>
                <Input
                  type="number"
                  min="0"
                  step="1"
                  value={threshold}
                  onChange={(event) => setThreshold(event.target.value)}
                  required
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setThresholdTarget(null)}
                  disabled={thresholdMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={thresholdMutation.isPending}>
                  {thresholdMutation.isPending ? "Saving..." : "Save threshold"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
