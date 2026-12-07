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
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

type RiderStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";

interface Rider {
  _id: string;
  name: string;
  phone: string;
  zoneId?: string;
  status: RiderStatus;
}

interface RiderInput {
  id?: string;
  name: string;
  phone: string;
  zoneId: string;
  status: RiderStatus;
}

const statusNames: Record<RiderStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  BLOCKED: "Blocked",
};

function statusTone(status: RiderStatus) {
  if (status === "ACTIVE") return "success";
  if (status === "BLOCKED") return "danger";
  return "warning";
}

export function RidersPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRider, setEditingRider] = useState<Rider | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [status, setStatus] = useState<RiderStatus>("ACTIVE");

  const ridersQuery = useQuery({
    queryKey: ["admin-module", "riders"],
    queryFn: () => apiRequest<Rider[]>("/admin/riders"),
  });

  const saveMutation = useMutation({
    mutationFn: (input: RiderInput) =>
      apiRequest<Rider>(`/admin/riders${input.id ? `/${input.id}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: JSON.stringify({
          name: input.name,
          phone: input.phone,
          zoneId: input.zoneId,
          ...(input.id ? { status: input.status } : {}),
        }),
      }),
    onSuccess: async (_rider, input) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-module", "riders"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-riders-options"] }),
      ]);
      toast.success(input.id ? "Rider updated" : "Rider created");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save rider");
    },
  });

  const openCreate = () => {
    setEditingRider(null);
    setName("");
    setPhone("");
    setZoneId("");
    setStatus("ACTIVE");
    setDialogOpen(true);
  };

  const openEdit = (rider: Rider) => {
    setEditingRider(rider);
    setName(rider.name);
    setPhone(rider.phone);
    setZoneId(rider.zoneId ?? "");
    setStatus(rider.status);
    setDialogOpen(true);
  };

  const riders = ridersQuery.data ?? [];
  const columns: ColumnDef<Rider>[] = [
    { accessorKey: "name", header: "Rider" },
    { accessorKey: "phone", header: "Phone" },
    {
      accessorKey: "zoneId",
      header: "Zone",
      cell: ({ row }) => row.original.zoneId || "—",
    },
    {
      accessorKey: "status",
      header: "Availability",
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
        <Button type="button" size="sm" variant="secondary" onClick={() => openEdit(row.original)}>
          Manage
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Riders"
        description="Manage rider contact details, service zones, and availability."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "riders.csv",
                  ["Name", "Phone", "Zone", "Status"],
                  riders.map((rider) => [
                    rider.name,
                    rider.phone,
                    rider.zoneId ?? "",
                    statusNames[rider.status],
                  ]),
                )
              }
              disabled={ridersQuery.isPending || riders.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={openCreate}>Add rider</Button>
          </div>
        }
      />
      {ridersQuery.isPending ? (
        <LoadingState label="Loading riders" />
      ) : ridersQuery.error ? (
        <ErrorState
          title="Could not load riders"
          description={ridersQuery.error.message}
          onRetry={() => void ridersQuery.refetch()}
        />
      ) : (
        <DataTable columns={columns} data={riders} searchablePlaceholder="Search riders or phone" />
      )}
      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {editingRider ? "Manage rider" : "Add rider"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              Set the rider’s contact details, zone, and current availability.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveMutation.mutate({
                  ...(editingRider ? { id: editingRider._id } : {}),
                  name: name.trim(),
                  phone: phone.trim(),
                  zoneId: zoneId.trim(),
                  status,
                });
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Name</span>
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Phone</span>
                <Input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  minLength={5}
                  maxLength={20}
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Zone ID</span>
                <Input
                  value={zoneId}
                  onChange={(event) => setZoneId(event.target.value)}
                  maxLength={100}
                  placeholder="Optional"
                />
              </label>
              {editingRider ? (
                <label className="block space-y-1.5 text-sm">
                  <span>Availability</span>
                  <select
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={status}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "ACTIVE" || value === "INACTIVE" || value === "BLOCKED") {
                        setStatus(value);
                      }
                    }}
                  >
                    {Object.entries(statusNames).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              ) : null}
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDialogOpen(false)}
                  disabled={saveMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving..." : "Save rider"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
