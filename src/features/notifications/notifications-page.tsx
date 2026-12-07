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

type Channel = "PUSH" | "SMS" | "EMAIL" | "WHATSAPP";
type CampaignStatus = "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "FAILED";

interface NotificationCampaign {
  _id: string;
  title: string;
  body: string;
  channel: Channel;
  status: CampaignStatus;
  recipientCount: number;
  createdAt: string;
  scheduledAt?: string;
}

interface CampaignForm {
  title: string;
  body: string;
  channel: Channel;
}

const channelNames: Record<Channel, string> = {
  PUSH: "Push notification",
  SMS: "SMS",
  EMAIL: "Email",
  WHATSAPP: "WhatsApp",
};

const statusNames: Record<CampaignStatus, string> = {
  DRAFT: "Draft",
  SCHEDULED: "Scheduled",
  SENDING: "Sending",
  SENT: "Sent",
  FAILED: "Failed",
};

function statusTone(status: CampaignStatus) {
  if (status === "SENT") return "success";
  if (status === "FAILED") return "danger";
  if (status === "SCHEDULED" || status === "SENDING") return "warning";
  return "neutral";
}

function dateLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState<Channel>("PUSH");

  const campaignsQuery = useQuery({
    queryKey: ["admin-notification-campaigns"],
    queryFn: () => apiRequest<NotificationCampaign[]>("/admin/notifications"),
  });

  const createMutation = useMutation({
    mutationFn: (input: CampaignForm) =>
      apiRequest<NotificationCampaign>("/admin/notifications", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-notification-campaigns"] });
      toast.success("Campaign draft saved");
      setDialogOpen(false);
      setTitle("");
      setBody("");
      setChannel("PUSH");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save campaign");
    },
  });

  const campaigns = campaignsQuery.data ?? [];
  const columns: ColumnDef<NotificationCampaign>[] = [
    { accessorKey: "title", header: "Campaign" },
    {
      accessorKey: "channel",
      header: "Channel",
      cell: ({ row }) => channelNames[row.original.channel],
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
      accessorKey: "recipientCount",
      header: "Recipients",
      cell: ({ row }) => row.original.recipientCount.toLocaleString("en-PK"),
    },
    {
      accessorKey: "createdAt",
      header: "Created",
      cell: ({ row }) => dateLabel(row.original.createdAt),
    },
    {
      id: "message",
      header: "Message",
      cell: ({ row }) => (
        <span className="block max-w-xs truncate" title={row.original.body}>
          {row.original.body}
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Compose and save campaign drafts. Sending is unavailable until delivery providers and audience targeting are configured."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "notification-campaigns.csv",
                  ["Title", "Channel", "Status", "Recipients", "Message", "Created"],
                  campaigns.map((campaign) => [
                    campaign.title,
                    channelNames[campaign.channel],
                    statusNames[campaign.status],
                    campaign.recipientCount,
                    campaign.body,
                    campaign.createdAt,
                  ]),
                )
              }
              disabled={campaignsQuery.isPending || campaigns.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={() => setDialogOpen(true)}>New draft</Button>
          </div>
        }
      />
      <div className="mb-5 rounded-lg border border-[#B7791F]/20 bg-[#B7791F]/[0.06] p-4 text-sm">
        <p className="font-medium">Campaign delivery is not configured</p>
        <p className="mt-1 text-[var(--muted)]">
          The current backend notification provider is development-only. Campaigns created here are
          drafts; no push, SMS, email, or WhatsApp messages will be sent.
        </p>
      </div>
      {campaignsQuery.isPending ? (
        <LoadingState label="Loading notification campaigns" />
      ) : campaignsQuery.error ? (
        <ErrorState
          title="Could not load campaigns"
          description={campaignsQuery.error.message}
          onRetry={() => void campaignsQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={campaigns}
          searchablePlaceholder="Search campaign title, channel, or message"
        />
      )}
      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !createMutation.isPending) setDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">New campaign draft</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              Save message content for review. This does not send or schedule a message.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                createMutation.mutate({
                  title: title.trim(),
                  body: body.trim(),
                  channel,
                });
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Campaign title</span>
                <Input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Channel</span>
                <select
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={channel}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "PUSH" || value === "SMS" || value === "EMAIL" || value === "WHATSAPP") {
                      setChannel(value);
                    }
                  }}
                >
                  {Object.entries(channelNames).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Message</span>
                <textarea
                  className="min-h-32 w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm"
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  maxLength={5000}
                  required
                />
                <span className="text-xs text-[var(--muted)]">{body.length}/5000</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDialogOpen(false)}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save draft"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
