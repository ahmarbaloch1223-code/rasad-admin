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

type BannerStatus = "ACTIVE" | "SCHEDULED" | "DRAFT" | "ARCHIVED";
type EditableBannerStatus = Exclude<BannerStatus, "ARCHIVED">;

interface BannerRecord {
  _id: string;
  title: string;
  imageUrl: string;
  placement?: string;
  sortOrder: number;
  schedule?: { startsAt: string; endsAt: string };
  status: BannerStatus;
}

interface BannerForm {
  title: string;
  imageUrl: string;
  placement: string;
  sortOrder: string;
  startsAt: string;
  endsAt: string;
  status: EditableBannerStatus;
}

const statusNames: Record<BannerStatus, string> = {
  ACTIVE: "Active",
  SCHEDULED: "Scheduled",
  DRAFT: "Draft",
  ARCHIVED: "Archived",
};

function statusTone(status: BannerStatus) {
  if (status === "ACTIVE") return "success";
  if (status === "ARCHIVED") return "neutral";
  if (status === "SCHEDULED") return "info";
  return "warning";
}

function dateTimeLocal(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function dateLabel(value?: string): string {
  if (!value) return "No schedule";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function emptyForm(): BannerForm {
  return {
    title: "",
    imageUrl: "",
    placement: "",
    sortOrder: "0",
    startsAt: "",
    endsAt: "",
    status: "DRAFT",
  };
}

function formFromBanner(banner: BannerRecord): BannerForm {
  return {
    title: banner.title,
    imageUrl: banner.imageUrl,
    placement: banner.placement ?? "",
    sortOrder: String(banner.sortOrder),
    startsAt: banner.schedule?.startsAt ? dateTimeLocal(banner.schedule.startsAt) : "",
    endsAt: banner.schedule?.endsAt ? dateTimeLocal(banner.schedule.endsAt) : "",
    status: banner.status === "ARCHIVED" ? "DRAFT" : banner.status,
  };
}

export function BannersPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<BannerRecord | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<BannerRecord | null>(null);
  const [form, setForm] = useState<BannerForm>(emptyForm);

  const bannersQuery = useQuery({
    queryKey: ["admin-module", "banners"],
    queryFn: () => apiRequest<BannerRecord[]>("/admin/banners"),
  });

  const saveMutation = useMutation({
    mutationFn: () => {
      const sortOrder = Number(form.sortOrder);
      if (!Number.isSafeInteger(sortOrder) || sortOrder < 0) {
        throw new Error("Sort order must be a non-negative whole number.");
      }

      const startsAt = form.startsAt ? new Date(form.startsAt) : null;
      const endsAt = form.endsAt ? new Date(form.endsAt) : null;
      if (Boolean(startsAt) !== Boolean(endsAt)) {
        throw new Error("Enter both schedule dates or leave both empty.");
      }
      if (
        (startsAt && Number.isNaN(startsAt.getTime())) ||
        (endsAt && Number.isNaN(endsAt.getTime()))
      ) {
        throw new Error("Enter valid schedule dates.");
      }
      if (startsAt && endsAt && startsAt.getTime() > endsAt.getTime()) {
        throw new Error("Schedule end time must be after start time.");
      }

      return apiRequest<BannerRecord>(
        `/admin/banners${editingBanner ? `/${editingBanner._id}` : ""}`,
        {
          method: editingBanner ? "PATCH" : "POST",
          body: JSON.stringify({
            title: form.title.trim(),
            imageUrl: form.imageUrl.trim(),
            placement: form.placement.trim() || undefined,
            sortOrder,
            startsAt: startsAt?.toISOString(),
            endsAt: endsAt?.toISOString(),
            status: form.status,
          }),
        },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", "banners"] });
      toast.success(editingBanner ? "Banner updated" : "Banner created");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save banner");
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (bannerId: string) =>
      apiRequest<BannerRecord>(`/admin/banners/${bannerId}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", "banners"] });
      toast.success("Banner archived");
      setArchiveTarget(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to archive banner");
    },
  });

  const openCreate = () => {
    setEditingBanner(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (banner: BannerRecord) => {
    setEditingBanner(banner);
    setForm(formFromBanner(banner));
    setDialogOpen(true);
  };

  const updateForm = <K extends keyof BannerForm>(key: K, value: BannerForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const banners = bannersQuery.data ?? [];
  const columns: ColumnDef<BannerRecord>[] = [
    { accessorKey: "title", header: "Banner" },
    { accessorKey: "placement", header: "Placement" },
    {
      accessorKey: "sortOrder",
      header: "Position",
    },
    {
      id: "schedule",
      header: "Schedule",
      accessorFn: (banner) =>
        banner.schedule
          ? `${dateLabel(banner.schedule.startsAt)} – ${dateLabel(banner.schedule.endsAt)}`
          : "No schedule",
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
            aria-label={`Edit ${row.original.title}`}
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
              aria-label={`Archive ${row.original.title}`}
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
        title="Banners"
        description="Manage app banner images, placements, ordering, and schedule windows."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "banners.csv",
                  ["Title", "Image URL", "Placement", "Position", "Status", "Starts", "Ends"],
                  banners.map((banner) => [
                    banner.title,
                    banner.imageUrl,
                    banner.placement ?? "",
                    banner.sortOrder,
                    statusNames[banner.status],
                    banner.schedule?.startsAt ?? "",
                    banner.schedule?.endsAt ?? "",
                  ]),
                )
              }
              disabled={bannersQuery.isPending || banners.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={openCreate}>Add banner</Button>
          </div>
        }
      />
      {bannersQuery.isPending ? (
        <LoadingState label="Loading banners" />
      ) : bannersQuery.error ? (
        <ErrorState
          title="Could not load banners"
          description={bannersQuery.error.message}
          onRetry={() => void bannersQuery.refetch()}
        />
      ) : (
        <DataTable columns={columns} data={banners} searchablePlaceholder="Search banners" />
      )}
      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {editingBanner ? "Edit banner" : "Add banner"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              Provide a hosted image URL. Schedule dates are optional, but must be entered together.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveMutation.mutate();
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Title</span>
                <Input
                  value={form.title}
                  onChange={(event) => updateForm("title", event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Image URL</span>
                <Input
                  type="url"
                  value={form.imageUrl}
                  onChange={(event) => updateForm("imageUrl", event.target.value)}
                  placeholder="https://..."
                  maxLength={2048}
                  required
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm">
                  <span>Placement</span>
                  <Input
                    value={form.placement}
                    onChange={(event) => updateForm("placement", event.target.value)}
                    maxLength={80}
                    placeholder="Optional"
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Position (lower comes first)</span>
                  <Input
                    type="number"
                    min="0"
                    step="1"
                    value={form.sortOrder}
                    onChange={(event) => updateForm("sortOrder", event.target.value)}
                    required
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Starts at (optional)</span>
                  <Input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(event) => updateForm("startsAt", event.target.value)}
                  />
                </label>
                <label className="block space-y-1.5 text-sm">
                  <span>Ends at (optional)</span>
                  <Input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(event) => updateForm("endsAt", event.target.value)}
                  />
                </label>
                <label className="block space-y-1.5 text-sm sm:col-span-2">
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
                  {saveMutation.isPending ? "Saving..." : "Save banner"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ConfirmDialog
        open={archiveTarget !== null}
        title="Archive banner?"
        description={archiveTarget ? `${archiveTarget.title} will no longer appear in the app.` : ""}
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
