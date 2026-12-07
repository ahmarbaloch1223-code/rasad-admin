"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";

type CustomerStatus = "PENDING" | "VERIFIED" | "BLOCKED";

interface Customer {
  _id: string;
  phone: string;
  name?: string;
  businessName?: string;
  customerType: "B2B" | "B2C";
  status: CustomerStatus;
  creditLimitPaisa: number;
}

interface CustomerRow {
  id: string;
  name: string;
  phone: string;
  type: "B2B" | "B2C";
  status: CustomerStatus;
  creditLimitPaisa: number;
}

interface CustomerPage {
  items: Customer[];
  page: number;
  pageSize: number;
  total: number;
}

const statusNames: Record<CustomerStatus, string> = {
  PENDING: "Pending",
  VERIFIED: "Verified",
  BLOCKED: "Blocked",
};

function toCustomerRow(customer: Customer): CustomerRow {
  return {
    id: customer._id,
    name: customer.businessName || customer.name || customer.phone,
    phone: customer.phone,
    type: customer.customerType,
    status: customer.status,
    creditLimitPaisa: customer.creditLimitPaisa,
  };
}

function formatPaisa(value: number): string {
  return `PKR ${(value / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

function statusTone(status: CustomerStatus) {
  if (status === "VERIFIED") return "success";
  if (status === "BLOCKED") return "danger";
  return "warning";
}

export function CustomersPage() {
  const queryClient = useQueryClient();
  const [editingCustomer, setEditingCustomer] = useState<CustomerRow | null>(null);
  const [status, setStatus] = useState<CustomerStatus>("PENDING");
  const [creditLimit, setCreditLimit] = useState("");

  const customersQuery = useQuery({
    queryKey: ["admin-module", "customers"],
    queryFn: async () => {
      const firstPage = await apiRequest<CustomerPage>(
        "/admin/customers?page=1&pageSize=100",
      );
      const customers = [...firstPage.items];
      const pageCount = Math.ceil(firstPage.total / firstPage.pageSize);
      for (let page = 2; page <= pageCount; page += 1) {
        const nextPage = await apiRequest<CustomerPage>(
          `/admin/customers?page=${page}&pageSize=100`,
        );
        customers.push(...nextPage.items);
      }
      return customers.map(toCustomerRow);
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingCustomer) throw new Error("Select a customer first.");
      const parsedLimit = Number(creditLimit);
      if (!Number.isFinite(parsedLimit) || parsedLimit < 0) {
        throw new Error("Credit limit must be zero or a positive amount.");
      }
      return apiRequest(`/admin/customers/${editingCustomer.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          creditLimitPaisa: Math.round(parsedLimit * 100),
        }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", "customers"] });
      toast.success("Customer account updated");
      setEditingCustomer(null);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to update customer");
    },
  });

  const openEdit = (customer: CustomerRow) => {
    setStatus(customer.status);
    setCreditLimit(String(customer.creditLimitPaisa / 100));
    setEditingCustomer(customer);
  };

  const rows = customersQuery.data ?? [];
  const columns: ColumnDef<CustomerRow, unknown>[] = [
    { accessorKey: "name", header: "Customer" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "type", header: "Type" },
    {
      accessorKey: "creditLimitPaisa",
      header: "Credit limit",
      cell: ({ row }) => formatPaisa(row.original.creditLimitPaisa),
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
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => openEdit(row.original)}
        >
          Manage
        </Button>
      ),
    },
  ];

  const exportRows = () =>
    downloadCsv(
      "customers.csv",
      ["Customer", "Phone", "Type", "Credit limit PKR", "Status"],
      rows.map((customer) => [
        customer.name,
        customer.phone,
        customer.type,
        customer.creditLimitPaisa / 100,
        statusNames[customer.status],
      ]),
    );

  return (
    <>
      <PageHeader
        title="Customers"
        description="Review customer verification and manage account credit limits."
        actions={
          <Button
            variant="secondary"
            onClick={exportRows}
            disabled={customersQuery.isPending || rows.length === 0}
          >
            Export CSV
          </Button>
        }
      />
      {customersQuery.isPending ? (
        <LoadingState label="Loading customers" />
      ) : customersQuery.error ? (
        <ErrorState
          title="Could not load customers"
          description={customersQuery.error.message}
          onRetry={() => void customersQuery.refetch()}
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          searchablePlaceholder="Search customers or phone"
        />
      )}
      <Dialog.Root
        open={editingCustomer !== null}
        onOpenChange={(open) => {
          if (!open) setEditingCustomer(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">Manage customer</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              {editingCustomer
                ? `${editingCustomer.name} • ${editingCustomer.phone}`
                : "Update the customer verification status and credit limit."}
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                updateMutation.mutate();
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Account status</span>
                <select
                  className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                  value={status}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (value === "PENDING" || value === "VERIFIED" || value === "BLOCKED") {
                      setStatus(value);
                    }
                  }}
                >
                  {Object.entries(statusNames).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Credit limit (PKR)</span>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={creditLimit}
                  onChange={(event) => setCreditLimit(event.target.value)}
                  required
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <Dialog.Close asChild>
                  <Button type="button" variant="secondary">Cancel</Button>
                </Dialog.Close>
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
