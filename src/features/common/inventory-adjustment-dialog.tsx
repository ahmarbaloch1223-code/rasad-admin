"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";

interface InventoryAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CatalogOption {
  _id: string;
  name: string;
}

export function InventoryAdjustmentDialog({ open, onOpenChange }: InventoryAdjustmentDialogProps) {
  const queryClient = useQueryClient();
  const actorId = useAuthStore((state) => state.profile?.id);
  const [warehouseId, setWarehouseId] = useState("");
  const [productId, setProductId] = useState("");
  const [movementType, setMovementType] = useState<"RECEIVE" | "ADJUST">("RECEIVE");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const options = useQuery({
    queryKey: ["inventory-adjustment-options"],
    enabled: open,
    queryFn: async () => {
      const [warehouses, products] = await Promise.all([
        apiRequest<CatalogOption[]>("/admin/warehouses"),
        apiRequest<CatalogOption[]>("/admin/products"),
      ]);
      return { warehouses, products };
    },
  });

  const mutation = useMutation({
    mutationFn: () => {
      if (!actorId) throw new Error("Admin session is missing. Sign in again.");
      const parsedQuantity = Number(quantity);
      const minimum = movementType === "ADJUST" ? 0 : 1;
      if (!Number.isInteger(parsedQuantity) || parsedQuantity < minimum) {
        throw new Error(
          movementType === "ADJUST"
            ? "On-hand quantity must be a non-negative whole number."
            : "Quantity received must be a positive whole number.",
        );
      }
      if (!warehouseId || !productId || !reason.trim()) {
        throw new Error("Select a warehouse and product, and enter a reason.");
      }
      return apiRequest("/admin/inventory/movements", {
        method: "POST",
        body: JSON.stringify({
          warehouseId,
          productId,
          type: movementType,
          quantity: parsedQuantity,
          reason: reason.trim(),
          actorId,
        }),
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-module", "inventory"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-summary"] }),
      ]);
      toast.success(movementType === "RECEIVE" ? "Stock received" : "Stock level updated");
      onOpenChange(false);
      setQuantity("");
      setReason("");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to update inventory");
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    mutation.mutate();
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
          <Dialog.Title className="text-lg font-semibold">Adjust stock</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
            Record a stock receipt or set the current on-hand quantity.
          </Dialog.Description>
          {options.isPending ? (
            <p className="mt-5 text-sm text-[var(--muted)]">Loading products and warehouses...</p>
          ) : options.error ? (
            <p className="mt-5 text-sm text-[var(--danger)]">
              Could not load inventory options: {options.error.message}
            </p>
          ) : !options.data?.warehouses.length || !options.data.products.length ? (
            <p className="mt-5 text-sm text-[var(--muted)]">
              Add at least one warehouse and product before adjusting stock.
            </p>
          ) : (
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block space-y-1.5 text-sm">
                <span>Warehouse</span>
                <select
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={warehouseId}
                  onChange={(event) => setWarehouseId(event.target.value)}
                  required
                >
                  <option value="">Select warehouse</option>
                  {options.data.warehouses.map((warehouse) => (
                    <option key={warehouse._id} value={warehouse._id}>
                      {warehouse.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Product</span>
                <select
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={productId}
                  onChange={(event) => setProductId(event.target.value)}
                  required
                >
                  <option value="">Select product</option>
                  {options.data.products.map((product) => (
                    <option key={product._id} value={product._id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Adjustment type</span>
                <select
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={movementType}
                  onChange={(event) =>
                    setMovementType(event.target.value === "ADJUST" ? "ADJUST" : "RECEIVE")
                  }
                >
                  <option value="RECEIVE">Receive quantity</option>
                  <option value="ADJUST">Set on-hand quantity</option>
                </select>
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>
                  {movementType === "RECEIVE" ? "Quantity received" : "New on-hand quantity"}
                </span>
                <Input
                  type="number"
                  inputMode="numeric"
                  min={movementType === "ADJUST" ? "0" : "1"}
                  step="1"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Reason</span>
                <Input
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={240}
                  placeholder="e.g. Supplier delivery or cycle count"
                  required
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close asChild>
                  <Button type="button" variant="secondary">
                    Cancel
                  </Button>
                </Dialog.Close>
                <Button type="submit" disabled={mutation.isPending || !actorId}>
                  {mutation.isPending ? "Saving..." : "Save adjustment"}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
