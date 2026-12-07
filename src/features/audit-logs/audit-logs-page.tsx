"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { DataTable } from "@/components/data-table/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

interface AuditLog {
  _id: string;
  actorId: string;
  actorType: "APP" | "ADMIN" | "SYSTEM";
  action: string;
  entity: string;
  entityId?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  ip?: string;
  createdAt: string;
}

interface AuditLogPage {
  items: AuditLog[];
  page: number;
  pageSize: number;
  total: number;
  hasNextPage: boolean;
}

const pageSize = 100;
const redactedKeys = /password|secret|token|authorization|otp|credential|private.?key/i;

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function safeJson(value: unknown): string {
  const redact = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(redact);
    if (typeof item !== "object" || item === null) return item;
    return Object.fromEntries(
      Object.entries(item).map(([key, child]) => [
        key,
        redactedKeys.test(key) ? "[REDACTED]" : redact(child),
      ]),
    );
  };
  return JSON.stringify(redact(value ?? {}), null, 2);
}

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [actorIdInput, setActorIdInput] = useState("");
  const [actorId, setActorId] = useState("");
  const [entityInput, setEntityInput] = useState("");
  const [entity, setEntity] = useState("");
  const [actionInput, setActionInput] = useState("");
  const [action, setAction] = useState("");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const logsQuery = useQuery({
    queryKey: ["admin-audit-logs", page, actorId, entity, action],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
      });
      if (actorId) params.set("actorId", actorId);
      if (entity) params.set("entity", entity);
      if (action) params.set("action", action);
      return apiRequest<AuditLogPage>(`/admin/audit-logs?${params.toString()}`);
    },
  });

  const logs = logsQuery.data?.items ?? [];
  const selectedChanges = selectedLog
    ? [
        { label: "Before", value: selectedLog.before },
        { label: "After", value: selectedLog.after },
      ]
    : [];
  const columns: ColumnDef<AuditLog>[] = [
    { accessorKey: "createdAt", header: "Time", cell: ({ row }) => dateLabel(row.original.createdAt) },
    { accessorKey: "actorType", header: "Actor type" },
    { accessorKey: "actorId", header: "Actor ID" },
    { accessorKey: "action", header: "Action" },
    { accessorKey: "entity", header: "Entity" },
    {
      accessorKey: "entityId",
      header: "Record ID",
      cell: ({ row }) => row.original.entityId || "—",
    },
    { accessorKey: "ip", header: "IP", cell: ({ row }) => row.original.ip || "—" },
    {
      id: "details",
      header: "Details",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setSelectedLog(row.original)}
        >
          View
        </Button>
      ),
    },
  ];

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActorId(actorIdInput.trim());
    setEntity(entityInput.trim());
    setAction(actionInput.trim());
    setPage(1);
  };

  const resetFilters = () => {
    setActorIdInput("");
    setActorId("");
    setEntityInput("");
    setEntity("");
    setActionInput("");
    setAction("");
    setPage(1);
  };

  return (
    <>
      <PageHeader
        title="Audit Logs"
        description="Review administrative and system changes, including actor, record, and timestamp."
        actions={
          <Button
            variant="secondary"
            disabled={logsQuery.isPending || logs.length === 0}
            onClick={() =>
              downloadCsv(
                "audit-logs.csv",
                ["Timestamp", "Actor type", "Actor ID", "Action", "Entity", "Record ID", "IP", "Before", "After"],
                logs.map((log) => [
                  log.createdAt,
                  log.actorType,
                  log.actorId,
                  log.action,
                  log.entity,
                  log.entityId ?? "",
                  log.ip ?? "",
                  safeJson(log.before),
                  safeJson(log.after),
                ]),
              )
            }
          >
            Export page CSV
          </Button>
        }
      />
      <form
        className="mb-4 grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto]"
        onSubmit={applyFilters}
      >
        <Input
          value={actorIdInput}
          onChange={(event) => setActorIdInput(event.target.value)}
          placeholder="Actor ID"
          aria-label="Filter by actor ID"
        />
        <Input
          value={entityInput}
          onChange={(event) => setEntityInput(event.target.value)}
          placeholder="Entity"
          aria-label="Filter by entity"
        />
        <Input
          value={actionInput}
          onChange={(event) => setActionInput(event.target.value)}
          placeholder="Action"
          aria-label="Filter by action"
        />
        <Button type="submit">Apply filters</Button>
        <Button type="button" variant="secondary" onClick={resetFilters}>
          Clear
        </Button>
      </form>
      {logsQuery.isPending ? (
        <LoadingState label="Loading audit logs" />
      ) : logsQuery.error ? (
        <ErrorState
          title="Could not load audit logs"
          description={logsQuery.error.message}
          onRetry={() => void logsQuery.refetch()}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={logs}
            searchablePlaceholder="Search this page of audit logs"
          />
          <div className="mt-3 flex items-center justify-between gap-3 text-sm text-[var(--muted)]">
            <span>
              {logsQuery.data?.total.toLocaleString("en-PK") ?? 0} matching records • Page {page}
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={!logsQuery.data?.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
      <Dialog.Root
        open={selectedLog !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedLog(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">Audit entry</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              {selectedLog
                ? `${selectedLog.action} • ${selectedLog.entity}${selectedLog.entityId ? ` • ${selectedLog.entityId}` : ""} • ${dateLabel(selectedLog.createdAt)}`
                : ""}
            </Dialog.Description>
            {selectedLog ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {selectedChanges.map(({ label, value }) => (
                  <section key={label} className="min-w-0">
                    <h3 className="mb-2 text-sm font-medium">{label}</h3>
                    <pre className="max-h-96 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs">
                      {safeJson(value)}
                    </pre>
                  </section>
                ))}
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
