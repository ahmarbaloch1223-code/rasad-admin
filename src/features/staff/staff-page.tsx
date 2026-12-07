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

type StaffStatus = "ACTIVE" | "LOCKED" | "DISABLED";

interface StaffAccount {
  _id: string;
  email: string;
  name: string;
  roleIds: string[];
  status: StaffStatus;
}

interface StaffRole {
  _id: string;
  name: string;
  permissions: string[];
}

interface StaffForm {
  name: string;
  email: string;
  password: string;
  roleIds: string[];
  status: StaffStatus;
}

const statusNames: Record<StaffStatus, string> = {
  ACTIVE: "Active",
  LOCKED: "Locked",
  DISABLED: "Disabled",
};

const availablePermissions = [
  { value: "orders.manage", label: "Orders and operations" },
  { value: "inventory.manage", label: "Inventory" },
  { value: "payments.manage", label: "Payments and credit" },
  { value: "customers.manage", label: "Customer accounts" },
  { value: "reports.view", label: "Reports" },
  { value: "staff.manage", label: "Staff and settings" },
  { value: "deliveries.manage", label: "Delivery app access" },
  { value: "*", label: "All permissions" },
];

function statusTone(status: StaffStatus) {
  if (status === "ACTIVE") return "success";
  if (status === "LOCKED") return "warning";
  return "danger";
}

function roleIdsAsStrings(roleIds: string[]): string[] {
  return roleIds.map((roleId) =>
    typeof roleId === "string" ? roleId : String(roleId),
  );
}

export function StaffPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffAccount | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [status, setStatus] = useState<StaffStatus>("ACTIVE");
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<StaffRole | null>(null);
  const [roleName, setRoleName] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);

  const staffQuery = useQuery({
    queryKey: ["admin-staff"],
    queryFn: () => apiRequest<StaffAccount[]>("/admin/staff"),
  });
  const rolesQuery = useQuery({
    queryKey: ["admin-staff-roles"],
    queryFn: () => apiRequest<StaffRole[]>("/admin/roles"),
  });

  const saveMutation = useMutation({
    mutationFn: (input: StaffForm & { id?: string }) =>
      apiRequest<StaffAccount>(`/admin/staff${input.id ? `/${input.id}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: JSON.stringify(
          input.id
            ? {
                name: input.name,
                status: input.status,
                roleIds: input.roleIds,
              }
            : {
                name: input.name,
                email: input.email,
                password: input.password,
                roleIds: input.roleIds,
              },
        ),
      }),
    onSuccess: async (_staff, input) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-staff"] });
      toast.success(input.id ? "Staff account updated" : "Staff account created");
      setDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save staff account");
    },
  });
  const saveRoleMutation = useMutation({
    mutationFn: (input: { id?: string; name: string; permissions: string[] }) =>
      apiRequest<StaffRole>(`/admin/roles${input.id ? `/${input.id}` : ""}`, {
        method: input.id ? "PATCH" : "POST",
        body: JSON.stringify({ name: input.name, permissions: input.permissions }),
      }),
    onSuccess: async (_role, input) => {
      await queryClient.invalidateQueries({ queryKey: ["admin-staff-roles"] });
      toast.success(input.id ? "Role updated" : "Role created");
      setRoleDialogOpen(false);
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save role");
    },
  });

  const openCreate = () => {
    setEditingStaff(null);
    setName("");
    setEmail("");
    setPassword("");
    setRoleIds([]);
    setStatus("ACTIVE");
    setDialogOpen(true);
  };

  const openEdit = (staff: StaffAccount) => {
    setEditingStaff(staff);
    setName(staff.name);
    setEmail(staff.email);
    setPassword("");
    setRoleIds(roleIdsAsStrings(staff.roleIds));
    setStatus(staff.status);
    setDialogOpen(true);
  };

  const roles = rolesQuery.data ?? [];
  const roleNames = new Map(roles.map((role) => [role._id, role.name]));
  const staff = staffQuery.data ?? [];
  const columns: ColumnDef<StaffAccount>[] = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "email", header: "Email" },
    {
      id: "roles",
      header: "Roles",
      cell: ({ row }) => {
        const assignedRoles = roleIdsAsStrings(row.original.roleIds)
          .map((id) => roleNames.get(id))
          .filter((roleName): roleName is string => Boolean(roleName));
        return assignedRoles.length ? assignedRoles.join(", ") : "No roles";
      },
    },
    {
      accessorKey: "status",
      header: "Account status",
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

  const toggleRole = (roleId: string) => {
    setRoleIds((current) =>
      current.includes(roleId)
        ? current.filter((id) => id !== roleId)
        : [...current, roleId],
    );
  };
  const roleColumns: ColumnDef<StaffRole>[] = [
    { accessorKey: "name", header: "Role" },
    {
      id: "permissions",
      header: "Permissions",
      cell: ({ row }) => row.original.permissions.join(", ") || "No permissions",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => {
            setEditingRole(row.original);
            setRoleName(row.original.name);
            setPermissions([...row.original.permissions]);
            setRoleDialogOpen(true);
          }}
        >
          Edit role
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Staff & Roles"
        description="Invite staff accounts, assign roles, and manage account access."
        actions={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() =>
                downloadCsv(
                  "staff.csv",
                  ["Name", "Email", "Roles", "Status"],
                  staff.map((account) => [
                    account.name,
                    account.email,
                    roleIdsAsStrings(account.roleIds)
                      .map((id) => roleNames.get(id) ?? id)
                      .join(", "),
                    statusNames[account.status],
                  ]),
                )
              }
              disabled={staffQuery.isPending || staff.length === 0}
            >
              Export CSV
            </Button>
            <Button onClick={openCreate}>Add staff</Button>
          </div>
        }
      />
      {staffQuery.isPending || rolesQuery.isPending ? (
        <LoadingState label="Loading staff and roles" />
      ) : staffQuery.error || rolesQuery.error ? (
        <ErrorState
          title="Could not load staff accounts"
          description={(staffQuery.error ?? rolesQuery.error)?.message}
          onRetry={() => {
            void staffQuery.refetch();
            void rolesQuery.refetch();
          }}
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-base font-semibold">Staff accounts</h2>
            <DataTable
              columns={columns}
              data={staff}
              searchablePlaceholder="Search staff or email"
            />
          </section>
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Roles and permissions</h2>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditingRole(null);
                  setRoleName("");
                  setPermissions([]);
                  setRoleDialogOpen(true);
                }}
              >
                Create role
              </Button>
            </div>
            <DataTable columns={roleColumns} data={roles} searchablePlaceholder="Search roles" />
          </section>
        </div>
      )}
      <Dialog.Root
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {editingStaff ? "Manage staff account" : "Create staff account"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              Assign roles to control which admin features this staff account can access.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveMutation.mutate({
                  ...(editingStaff ? { id: editingStaff._id } : {}),
                  name: name.trim(),
                  email: email.trim().toLowerCase(),
                  password,
                  roleIds,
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
                  required
                />
              </label>
              <label className="block space-y-1.5 text-sm">
                <span>Email</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={editingStaff !== null}
                  required
                />
              </label>
              {!editingStaff ? (
                <label className="block space-y-1.5 text-sm">
                  <span>Temporary password</span>
                  <Input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />
                </label>
              ) : null}
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Assigned roles</legend>
                {roles.length === 0 ? (
                  <p className="text-sm text-[var(--muted)]">
                    No roles are configured. Create a role before inviting staff.
                  </p>
                ) : (
                  <div className="space-y-2 rounded-lg border border-[var(--border)] p-3">
                    {roles.map((role) => (
                      <label key={role._id} className="flex items-start gap-2 text-sm">
                        <input
                          type="checkbox"
                          className="mt-0.5 accent-[var(--primary)]"
                          checked={roleIds.includes(role._id)}
                          onChange={() => toggleRole(role._id)}
                        />
                        <span>
                          <span className="block font-medium">{role.name}</span>
                          <span className="text-xs text-[var(--muted)]">
                            {role.permissions.length} permissions
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
              {editingStaff ? (
                <label className="block space-y-1.5 text-sm">
                  <span>Account status</span>
                  <select
                    className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    value={status}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (value === "ACTIVE" || value === "LOCKED" || value === "DISABLED") {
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
                <Button
                  type="submit"
                  disabled={saveMutation.isPending || (!editingStaff && roles.length === 0)}
                >
                  {saveMutation.isPending ? "Saving..." : "Save account"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <Dialog.Root
        open={roleDialogOpen}
        onOpenChange={(open) => {
          if (!open && !saveRoleMutation.isPending) setRoleDialogOpen(false);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
            <Dialog.Title className="text-lg font-semibold">
              {editingRole ? "Edit role" : "Create role"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
              Choose the admin permissions assigned to this role.
            </Dialog.Description>
            <form
              className="mt-5 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveRoleMutation.mutate({
                  ...(editingRole ? { id: editingRole._id } : {}),
                  name: roleName.trim(),
                  permissions,
                });
              }}
            >
              <label className="block space-y-1.5 text-sm">
                <span>Role name</span>
                <Input
                  value={roleName}
                  onChange={(event) => setRoleName(event.target.value)}
                  minLength={2}
                  required
                />
              </label>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Permissions</legend>
                <div className="space-y-2 rounded-lg border border-[var(--border)] p-3">
                  {availablePermissions.map((permission) => (
                    <label key={permission.value} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="accent-[var(--primary)]"
                        checked={permissions.includes(permission.value)}
                        onChange={() =>
                          setPermissions((current) =>
                            current.includes(permission.value)
                              ? current.filter((value) => value !== permission.value)
                              : [...current, permission.value],
                          )
                        }
                      />
                      {permission.label}
                      <span className="ms-auto text-xs text-[var(--muted)]">
                        {permission.value}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRoleDialogOpen(false)}
                  disabled={saveRoleMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saveRoleMutation.isPending}>
                  {saveRoleMutation.isPending ? "Saving..." : "Save role"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
