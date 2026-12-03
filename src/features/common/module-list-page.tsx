"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { moduleData, type ModuleRow } from "@/mocks/fixtures/module-data";

interface ModuleListPageProps {
  module: string;
  title: string;
  description: string;
  actionLabel: string;
}

const columns: ColumnDef<ModuleRow>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "detail", header: "Details" },
  { accessorKey: "meta", header: "Summary" },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status;
      const tone =
        status === "Active" || status === "Verified"
          ? "success"
          : status === "Blocked"
            ? "danger"
            : status === "Pending"
              ? "warning"
              : "info";
      return StatusBadge({ children: status, tone });
    },
  },
];

export function ModuleListPage({ module, title, description, actionLabel }: ModuleListPageProps) {
  const data = moduleData[module] ?? [];
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <Button variant="secondary">Export</Button>
            <Button>{actionLabel}</Button>
          </>
        }
      />
      <DataTable
        columns={columns}
        data={data}
        searchablePlaceholder={`Search ${title.toLowerCase()}`}
      />
    </>
  );
}
