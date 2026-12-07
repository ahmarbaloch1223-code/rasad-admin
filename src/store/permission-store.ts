import { create } from "zustand";
import type { Permission } from "@/components/common/permission";

interface PermissionState {
  role: "Super Admin" | "Operations" | "Warehouse" | "Finance" | "Support";
  permissions: Permission[];
}

export const usePermissionStore = create<PermissionState>(() => ({
  role: "Super Admin",
  permissions: [
    "orders.manage",
    "inventory.manage",
    "payments.manage",
    "staff.manage",
    "customers.manage",
    "reports.view",
  ],
}));
