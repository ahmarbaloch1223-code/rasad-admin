"use client";

import type { ReactNode } from "react";
import { usePermissionStore } from "@/store/permission-store";

export type Permission =
  | "orders.manage"
  | "inventory.manage"
  | "payments.manage"
  | "staff.manage"
  | "customers.manage"
  | "reports.view";

interface PermissionProps {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}

export function Can({ permission, children, fallback = null }: PermissionProps) {
  const permissions = usePermissionStore((state) => state.permissions);
  return permissions.includes(permission) ? <>{children}</> : <>{fallback}</>;
}
