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

type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED";

interface TicketMessage {
  senderType: "APP" | "ADMIN";
  senderId: string;
  message: string;
  sentAt: string;
}

interface SupportTicket {
  _id: string;
  userId:
    | string
    | { _id?: string; name?: string; businessName?: string; phone?: string };
  subject: string;
  category: string;
  status: TicketStatus;
  assignedTo?: string | { _id: string; name: string; email?: string } | null;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

interface SupportAssignee {
  _id: string;
  name: string;
}

const ticketStatuses: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING",
  "RESOLVED",
  "CLOSED",
];

const statusNames: Record<TicketStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  WAITING: "Waiting",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

function statusTone(status: TicketStatus) {
  if (status === "RESOLVED" || status === "CLOSED") return "success";
  if (status === "WAITING") return "warning";
  if (status === "OPEN") return "info";
  return "neutral";
}

function customerName(user: SupportTicket["userId"]): string {
  if (typeof user === "string") return user;
  return user.businessName || user.name || user.phone || user._id || "Customer";
}

function assigneeId(value: SupportTicket["assignedTo"]): string {
  if (typeof value === "string") return value;
  return value?._id ?? "";
}

function assigneeName(value: SupportTicket["assignedTo"]): string {
  if (!value) return "Unassigned";
  if (typeof value === "string") return value;
  return value.name || value.email || "Assigned";
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export function SupportPage() {
  const queryClient = useQueryClient();
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [status, setStatus] = useState<TicketStatus>("OPEN");
  const [assignedTo, setAssignedTo] = useState("");
  const [reply, setReply] = useState("");

  const ticketsQuery = useQuery({
    queryKey: ["admin-support-tickets"],
    queryFn: () => apiRequest<SupportTicket[]>("/admin/support/tickets"),
  });
  const assigneesQuery = useQuery({
    queryKey: ["admin-support-assignees"],
    queryFn: () => apiRequest<SupportAssignee[]>("/admin/support/tickets/assignees"),
  });

  const updateMutation = useMutation({
    mutationFn: (input: {
      id: string;
      status: TicketStatus;
      assignedTo: string | null;
    }) =>
      apiRequest<SupportTicket>(`/admin/support/tickets/${input.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: input.status,
          assignedTo: input.assignedTo,
        }),
      }),
    onSuccess: async (ticket) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      setSelectedTicket(ticket);
      toast.success("Ticket updated");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to update ticket");
    },
  });

  const replyMutation = useMutation({
    mutationFn: (input: { id: string; message: string }) =>
      apiRequest<SupportTicket>(`/admin/support/tickets/${input.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ message: input.message }),
      }),
    onSuccess: async (ticket) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      setSelectedTicket(ticket);
      setStatus(ticket.status);
      setAssignedTo(assigneeId(ticket.assignedTo));
      setReply("");
      toast.success("Reply sent");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to send reply");
    },
  });

  const openTicket = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setStatus(ticket.status);
    setAssignedTo(assigneeId(ticket.assignedTo));
    setReply("");
  };

  const tickets = ticketsQuery.data ?? [];
  const columns: ColumnDef<SupportTicket>[] = [
    { accessorKey: "subject", header: "Subject" },
    {
      id: "customer",
      header: "Customer",
      accessorFn: (ticket) => customerName(ticket.userId),
    },
    { accessorKey: "category", header: "Category" },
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
      id: "assignedTo",
      header: "Assigned to",
      accessorFn: (ticket) => assigneeName(ticket.assignedTo),
    },
    {
      accessorKey: "updatedAt",
      header: "Last updated",
      cell: ({ row }) => dateLabel(row.original.updatedAt),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => openTicket(row.original)}
        >
          View ticket
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Support"
        description="Review customer tickets, assign staff, update status, and reply."
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadCsv(
                "support-tickets.csv",
                ["Subject", "Customer", "Category", "Status", "Assigned to", "Created"],
                tickets.map((ticket) => [
                  ticket.subject,
                  customerName(ticket.userId),
                  ticket.category,
                  statusNames[ticket.status],
                  assigneeName(ticket.assignedTo),
                  ticket.createdAt,
                ]),
              )
            }
            disabled={ticketsQuery.isPending || tickets.length === 0}
          >
            Export CSV
          </Button>
        }
      />
      {ticketsQuery.isPending ? (
        <LoadingState label="Loading support tickets" />
      ) : ticketsQuery.error ? (
        <ErrorState
          title="Could not load support tickets"
          description={ticketsQuery.error.message}
          onRetry={() => void ticketsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={tickets}
          searchablePlaceholder="Search tickets, customers, or category"
        />
      )}
      <Dialog.Root
        open={selectedTicket !== null}
        onOpenChange={(open) => {
          if (!open && !updateMutation.isPending && !replyMutation.isPending) {
            setSelectedTicket(null);
          }
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {selectedTicket?.subject ?? "Support ticket"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              {selectedTicket
                ? `${customerName(selectedTicket.userId)} • ${selectedTicket.category} • Created ${dateLabel(selectedTicket.createdAt)}`
                : ""}
            </Dialog.Description>
            {selectedTicket ? (
              <div className="mt-5 space-y-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-sm">
                    <span>Status</span>
                    <select
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                      value={status}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (ticketStatuses.includes(value as TicketStatus)) {
                          setStatus(value as TicketStatus);
                        }
                      }}
                    >
                      {ticketStatuses.map((value) => (
                        <option key={value} value={value}>{statusNames[value]}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1.5 text-sm">
                    <span>Assigned staff</span>
                    <select
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                      value={assignedTo}
                      onChange={(event) => setAssignedTo(event.target.value)}
                      disabled={assigneesQuery.isPending || Boolean(assigneesQuery.error)}
                    >
                      <option value="">Unassigned</option>
                      {(assigneesQuery.data ?? []).map((assignee) => (
                        <option key={assignee._id} value={assignee._id}>
                          {assignee.name}
                        </option>
                      ))}
                    </select>
                    {assigneesQuery.error ? (
                      <span className="text-xs text-[var(--danger)]">
                        Could not load staff: {assigneesQuery.error.message}
                      </span>
                    ) : null}
                  </label>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={updateMutation.isPending}
                    onClick={() =>
                      updateMutation.mutate({
                        id: selectedTicket._id,
                        status,
                        assignedTo: assignedTo || null,
                      })
                    }
                  >
                    {updateMutation.isPending ? "Saving..." : "Save ticket"}
                  </Button>
                </div>
                <section className="space-y-3">
                  <h3 className="text-sm font-semibold">Conversation</h3>
                  <div className="max-h-72 space-y-3 overflow-y-auto rounded-lg border border-[var(--border)] p-3">
                    {selectedTicket.messages.map((message, index) => (
                      <article
                        key={`${message.sentAt}-${index}`}
                        className={`rounded-lg p-3 ${
                          message.senderType === "ADMIN"
                            ? "ms-6 bg-[var(--primary)]/10"
                            : "me-6 bg-[var(--background)]"
                        }`}
                      >
                        <div className="flex justify-between gap-3 text-xs text-[var(--muted)]">
                          <span>{message.senderType === "ADMIN" ? "Staff" : "Customer"}</span>
                          <time>{dateLabel(message.sentAt)}</time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm">{message.message}</p>
                      </article>
                    ))}
                    {selectedTicket.messages.length === 0 ? (
                      <p className="text-sm text-[var(--muted)]">No messages yet.</p>
                    ) : null}
                  </div>
                </section>
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const message = reply.trim();
                    if (!message) return;
                    replyMutation.mutate({ id: selectedTicket._id, message });
                  }}
                >
                  <label className="block space-y-1.5 text-sm">
                    <span>Reply to customer</span>
                    <Input
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      maxLength={5000}
                      required
                    />
                  </label>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={replyMutation.isPending || !reply.trim()}>
                      {replyMutation.isPending ? "Sending..." : "Send reply"}
                    </Button>
                  </div>
                </form>
              </div>
            ) : null}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
