"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

type PromotionType = "PERCENT" | "FIXED" | "FREE_DELIVERY";
type PromotionStatus = "ACTIVE" | "SCHEDULED" | "DRAFT" | "ARCHIVED";

interface Promotion {
  _id: string;
  code: string;
  type: PromotionType;
  value: number;
  minimumOrderPaisa: number;
  usageLimit: number;
  perUserLimit: number;
  usageCount: number;
  startsAt: string;
  endsAt: string;
  status: PromotionStatus;
}

interface PromotionForm {
  code: string;
  type: PromotionType;
  value: string;
  minimumOrder: string;
  usageLimit: string;
  perUserLimit: string;
  startsAt: string;
  endsAt: string;
  status: Exclude<PromotionStatus, "ARCHIVED">;
}

const typeNames: Record<PromotionType, string> = {
  PERCENT: "Percentage discount",
  FIXED: "Fixed discount",
  FREE_DELIVERY: "Free delivery",
};

const statusNames: Record<PromotionStatus, string> = {
  ACTIVE: "Active",
  SCHEDULED: "Scheduled",
  DRAFT: "Draft",
  ARCHIVED: "Archived",
};

function statusTone(status: PromotionStatus) {
  if (status === "ACTIVE") return "success";
  if (status === "ARCHIVED") return "neutral";
  if (status === "SCHEDULED") return "info";
  return "warning";
}

function dateTimeLocal(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function amountLabel(promo: Promotion): string {
  if (promo.type === "PERCENT") return `${promo.value}%`;
  if (promo.type === "FREE_DELIVERY") return "Free delivery";
  return `PKR ${(promo.value / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function parseNonNegativeInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${label} must be a non-negative whole number.`);
  }
  return parsed;
}

function toForm(promo: Promotion): PromotionForm {
  return {
    code: promo.code,
    type: promo.type,
    value:
      promo.type === "FIXED"
        ? String(promo.value / 100)
        : String(promo.value),
    minimumOrder: String(promo.minimumOrderPaisa / 100),
    usageLimit: String(promo.usageLimit),
    perUserLimit: String(promo.perUserLimit),
    startsAt: dateTimeLocal(promo.startsAt),
    endsAt: dateTimeLocal(promo.endsAt),
    status: promo.status === "ARCHIVED" ? "DRAFT" : promo.status,
  };
}

export function PromotionsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Promotion | null>(null);
  const [form, setForm] = useState<PromotionForm>({
    code: "",
    type: "PERCENT",
    value: "10",
    minimumOrder: "0",
    usageLimit: "0",
    perUserLimit: "0",
    startsAt: "",
    endsAt: "",
    status: "DRAFT",
  });

  const promotionsQuery = useQuery({
    queryKey: ["admin-module", "promotions"],
    queryFn: () => apiRequest<Promotion[]>("/admin/promotions"),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const valueNumber = Number(form.value);
      if (!Number.isFinite(valueNumber) || valueNumber < 0) {
        throw new Error("Promotion value must be zero or a positive amount.");
      }
      if (form.type === "PERCENT" && valueNumber > 100) {
        throw new Error("Percentage discount cannot exceed 100%.");
      }
      if (form.type === "FIXED" && !Number.isSafeInteger(Math.round(valueNumber * 100))) {
        throw new Error("Fixed discount must be a valid PKR amount.");
      }
      const startsAt = new Date(form.startsAt);
      const endsAt = new Date(form.endsAt);
      if (
        !form.startsAt ||
        !form.endsAt ||
        Number.isNaN(startsAt.getTime()) ||
        Number.isNaN(endsAt.getTime())
      ) {
        throw new Error("Enter valid promotion start and end dates.");
      }
      if (startsAt.getTime() > endsAt.getTime()) {
        throw new Error("Promotion end time must be after its start time.");
      }

      const payload = {
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value:
          form.type === "FIXED"
            ? Math.round(valueNumber * 100)
            : form.type === "FREE_DELIVERY"
              ? 0
              : Math.round(valueNumber),
        minimumOrderPaisa: Math.round(Number(form.minimumOrder) * 100),
        usageLimit: parseNonNegativeInteger(form.usageLimit, "Usage limit"),
        perUserLimit: parseNonNegativeInteger(form.perUserLimit, "Per-user limit"),
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        status: form.status,
      };
      if (!Number.isSafeInteger(payload.minimumOrderPaisa) || payload.minimumOrderPaisa < 0) {
        throw new Error("Minimum order must be a non-negative PKR amount.");
      }

      return apiRequest<Promotion>(
        `/admin/promotions${editingPromotion ? `/${editingPromotion._id}` : ""}`,
        {
          method: editingPromotion ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", "promotions"] });
      toast.success(editingPromotion ? "Promotion updated" : "Promotion created");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save promotion");
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (promotionId: string) =>
      apiRequest<Promotion>(`/admin/promotions/${promotionId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", "promotions"] });
      setArchiveTarget(null);
      toast.success("Promotion archived");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to archive promotion");
    },
  });

  const openCreate = () => {
    setEditingPromotion(null);
    setForm({
      code: "",
      type: "PERCENT",
      value: "10",
      minimumOrder: "0",
      usageLimit: "0",
      perUserLimit: "0",
      startsAt: dateTimeLocal(new Date()),
      endsAt: dateTimeLocal(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      status: "DRAFT",
    });
    setDialogOpen(true);
  };

  const openEdit = (promotion: Promotion) => {
    setEditingPromotion(promotion);
    setForm(toForm(promotion));
    setDialogOpen(true);
  };

  const updateForm = <K extends keyof PromotionForm>(key: K, value: PromotionForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const promotions = promotionsQuery.data ?? [];
  const columns: ColumnDef<Promotion>[] = [
    { accessorKey: "code", header: "Code" },
    {
      accessorKey: "type",
      header: "Offer",
      cell: ({ row }) => `${typeNames[row.original.type]} • ${amountLabel(row.original)}`,
    },
    {
      accessorKey: "minimumOrderPaisa",
      header: "Minimum order",
      cell: ({ row }) =>
        `PKR ${(row.original.minimumOrderPaisa / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`,
    },
    {
      id: "usage",
      header: "Usage",
      cell: ({ row }) =>
        `${row.original.usageCount}${row.original.usageLimit ? ` / ${row.original.usageLimit}` : " / unlimited"}`,
    },
    {
      accessorKey: "startsAt",
      header: "Starts",
      cell: ({ row }) => dateLabel(row.original.startsAt),
    },
    {
      accessorKey: "endsAt",
      header: "Ends",
      cell: ({ row }) => dateLabel(row.original.endsAt),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusBadge tone={statusTone(row.original.status)}>
          {statusNames[row.original.status]}
        </StatusBadge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => openEdit(row.original)}
            aria-label={`Edit ${row.original.code}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          {row.original.status !== "ARCHIVED" ? (
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() => setArchiveTarget(row.original)}
              aria-label={`Archive ${row.original.code}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Archive
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Promotions"
        description="Manage promo codes, discount rules, eligibility minimums, and validity windows."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "promotions.csv",
                  ["Code", "Type", "Value", "Minimum order PKR", "Usage", "Usage limit", "Status", "Starts", "Ends"],
                  promotions.map((promotion) => [
                    promotion.code,
                    typeNames[promotion.type],
                    amountLabel(promotion),
                    promotion.minimumOrderPaisa / 100,
                    promotion.usageCount,
                    promotion.usageLimit || "Unlimited",
                    statusNames[promotion.status],
                    promotion.startsAt,
                    promotion.endsAt,
                  ]),
                )
              }
              disabled={promotionsQuery.isPending || promotions.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={openCreate}>Create promotion</Button>
          </div>
        }
      />
      {promotionsQuery.isPending ? (
        <LoadingState label="Loading promotions" />
      ) : promotionsQuery.error ? (
        <ErrorState
          title="Could not load promotions"
          description={promotionsQuery.error.message}
          onRetry={() => void promotionsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={promotions}
          searchablePlaceholder="Search promo codes and offer types"
        />
      )}
      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {editingPromotion ? "Edit promotion" : "Create promotion"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              A usage limit of zero means unlimited use.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveMutation.mutate();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm">
                  <span>Promo code</span>
                  <Input
                    value={form.code}
                    onChange={(event) => updateForm("code", event.target.value.toUpperCase())}
                    minLength={2}
                    maxLength={40}
                    pattern="[A-Za-z0-9_-]+"
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Offer type</span>
                  <select
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={form.type}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "PERCENT" || value === "FIXED" || value === "FREE_DELIVERY") {
                        updateForm("type", value);
                        updateForm(
                          "value",
                          value === "PERCENT" ? "10" : value === "FIXED" ? "100" : "0",
                        );
                      }
                    }}
                  >
                    {Object.entries(typeNames).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                {form.type !== "FREE_DELIVERY" ? (
                  <label className="block space-y-1.5 text-sm">
                    <span>{form.type === "PERCENT" ? "Discount percent" : "Discount amount (PKR)"}</span>
                    <Input
                      type="number"
                      min="0"
                      max={form.type === "PERCENT" ? "100" : undefined}
                      step={form.type === "PERCENT" ? "1" : "0.01"}
                      value={form.value}
                      onChange={(event) => updateForm("value", event.target.value)}
                      required
                    />
                  </label>
                ) : (
                  <p className="flex items-center text-sm text-[var(--muted)]">
                    Delivery fee is waived; no discount amount is needed.
                  </p>
                )}
                <label className="block space-y-1.5 text-sm">
                  <span>Minimum order (PKR)</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimumOrder}
                    onChange={(event) => updateForm("minimumOrder", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Total usage limit (0 = unlimited)</span>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={form.usageLimit}
                    onChange={(event) => updateForm("usageLimit", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Per-customer limit (0 = unlimited)</span>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={form.perUserLimit}
                    onChange={(event) => updateForm("perUserLimit", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Starts at</span>
                  <Input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(event) => updateForm("startsAt", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Ends at</span>
                  <Input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(event) => updateForm("endsAt", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Status</span>
                  <select
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={form.status}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "ACTIVE" || value === "SCHEDULED" || value === "DRAFT") {
                        updateForm("status", value);
                      }
                    }}
                  >
                    {(["DRAFT", "SCHEDULED", "ACTIVE"] as const).map((value) => (
                      <option key={value} value={value}>{statusNames[value]}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close asChild>
                  <Button type="button" variant="secondary" disabled={saveMutation.isPending}>
                    Cancel
                  </Button>
                </Dialog.Close>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving..." : "Save promotion"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ConfirmDialog
        open={archiveTarget !== null}
        title="Archive promotion?"
        description={
          archiveTarget
            ? `${archiveTarget.code} will no longer be available to customers.`
            : ""
        }
        confirmLabel={archiveMutation.isPending ? "Archiving..." : "Archive"}
        onOpenChange={(open) => {
          if (!open && !archiveMutation.isPending) setArchiveTarget(null);
        }}
        onConfirm={() => {
          if (archiveTarget) archiveMutation.mutate(archiveTarget._id);
        }}
      />
    </>
  );
}
