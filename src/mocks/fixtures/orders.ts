import type { ColumnDef } from "@tanstack/react-table";
import { StatusBadge } from "@/components/ui/status-badge";

export type OrderStatus =
  "New" | "Confirmed" | "Packing" | "Out for delivery" | "Delivered" | "Cancelled" | "Returned";

export interface OrderRow {
  id: string;
  recordId?: string;
  backendStatus?:
    "NEW" | "CONFIRMED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED" | "RETURNED";
  customer: string;
  city: string;
  items: number;
  total: number;
  payment: "COD" | "Wallet" | "Card";
  status: OrderStatus;
}

export const orders: OrderRow[] = [
  {
    id: "RS-10482",
    customer: "Al-Falah Traders",
    city: "Karachi",
    items: 18,
    total: 24860,
    payment: "COD",
    status: "Packing",
  },
  {
    id: "RS-10481",
    customer: "Ayesha Bakery",
    city: "Lahore",
    items: 9,
    total: 12340,
    payment: "Wallet",
    status: "Confirmed",
  },
  {
    id: "RS-10480",
    customer: "Hamza Store",
    city: "Islamabad",
    items: 14,
    total: 19650,
    payment: "Card",
    status: "Out for delivery",
  },
  {
    id: "RS-10479",
    customer: "Nadia Households",
    city: "Karachi",
    items: 6,
    total: 7890,
    payment: "COD",
    status: "Delivered",
  },
  {
    id: "RS-10478",
    customer: "Mughal Darbar",
    city: "Rawalpindi",
    items: 24,
    total: 43220,
    payment: "COD",
    status: "New",
  },
  {
    id: "RS-10477",
    customer: "Sana General Store",
    city: "Faisalabad",
    items: 11,
    total: 16580,
    payment: "Wallet",
    status: "Cancelled",
  },
];

export const orderColumns: ColumnDef<OrderRow>[] = [
  { accessorKey: "id", header: "Order" },
  { accessorKey: "customer", header: "Customer" },
  { accessorKey: "city", header: "City" },
  { accessorKey: "items", header: "Items" },
  {
    accessorKey: "total",
    header: "Total",
    cell: ({ row }) => `PKR ${row.original.total.toLocaleString("en-PK")}`,
  },
  { accessorKey: "payment", header: "Payment" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status;
      const tone =
        status === "Delivered"
          ? "success"
          : status === "Cancelled" || status === "Returned"
            ? "danger"
            : status === "Packing"
              ? "info"
              : status === "New"
                ? "warning"
                : "neutral";
      return StatusBadge({ children: status, tone });
    },
  },
];
