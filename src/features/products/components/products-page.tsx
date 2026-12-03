"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { products, type ProductRow } from "@/mocks/fixtures/products";

const columns: ColumnDef<ProductRow>[] = [
  { accessorKey: "name", header: "Product" },
  { accessorKey: "sku", header: "SKU" },
  { accessorKey: "category", header: "Category" },
  {
    accessorKey: "price",
    header: "Price",
    cell: ({ row }) => `PKR ${row.original.price.toLocaleString("en-PK")}`,
  },
  {
    accessorKey: "stock",
    header: "Stock",
    cell: ({ row }) =>
      row.original.stock === 0
        ? StatusBadge({ children: "Out of stock", tone: "danger" })
        : String(row.original.stock),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) =>
      StatusBadge({
        children: row.original.status,
        tone: row.original.status === "Active" ? "success" : "neutral",
      }),
  },
];

export function ProductsPage() {
  return (
    <>
      <PageHeader
        title="Products"
        description="Manage catalog, pricing, variants, and availability."
        actions={
          <>
            <Button variant="secondary">Import CSV</Button>
            <Button>Add product</Button>
          </>
        }
      />
      <DataTable columns={columns} data={products} searchablePlaceholder="Search products or SKU" />
    </>
  );
}
