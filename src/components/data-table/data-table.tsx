"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  searchablePlaceholder?: string;
}

export function DataTable<TData>({ columns, data, searchablePlaceholder }: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  // The table API exposes mutable function objects that React Compiler cannot memoize.
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="mobile-card-table overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
      {searchablePlaceholder ? (
        <div className="border-b border-[var(--border)] p-3">
          <input
            className="h-9 w-full max-w-sm rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 text-sm outline-none"
            placeholder={searchablePlaceholder}
            aria-label={searchablePlaceholder}
          />
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-[var(--background)] text-left text-xs text-[var(--muted)]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="h-11 px-4 font-medium whitespace-nowrap">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-t border-[var(--border)] hover:bg-black/[0.018]">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="h-14 px-4">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex h-14 items-center justify-end gap-2 border-t border-[var(--border)] px-4">
        <span className="me-auto text-xs text-[var(--muted)]">
          {table.getFilteredRowModel().rows.length} results
        </span>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
