"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Dialog from "@radix-ui/react-dialog";
import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { fetchAdminModuleRows } from "@/services/admin-module-data";
import type { ModuleRow } from "@/mocks/fixtures/module-data";
import { apiRequest } from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv";
import { InventoryAdjustmentDialog } from "@/features/common/inventory-adjustment-dialog";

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
          : status === "Blocked" ||
              status === "Archived" ||
              status === "Disabled" ||
              status === "Failed"
            ? "danger"
            : status === "Pending" || status === "Low Stock"
              ? "warning"
              : "info";
      return StatusBadge({ children: status, tone });
    },
  },
];

export function ModuleListPage({ module, title, description, actionLabel }: ModuleListPageProps) {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [inventoryDialogOpen, setInventoryDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ModuleRow | null>(null);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [price, setPrice] = useState("");
  const [mrp, setMrp] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const supportsCreate = ["categories", "brands", "products"].includes(module);
  const {
    data = [],
    error,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["admin-module", module],
    queryFn: () => fetchAdminModuleRows(module),
  });
  const catalogOptions = useQuery({
    queryKey: ["catalog-create-options"],
    enabled: module === "products" && dialogOpen,
    queryFn: async () => {
      const [categories, brands] = await Promise.all([
        apiRequest<Array<{ _id: string; name: string }>>("/admin/categories"),
        apiRequest<Array<{ _id: string; name: string }>>("/admin/brands"),
      ]);
      return { categories, brands };
    },
  });
  const saveMutation = useMutation({
    mutationFn: async () => {
      const slug = name
        .trim()
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

      if (module === "products") {
        return apiRequest(`/admin/products${editingId ? `/${editingId}` : ""}`, {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify({
            name: name.trim(),
            slug,
            sku: sku.trim(),
            categoryId,
            brandId,
            pricePaisa: Math.round(Number(price) * 100),
            mrpPaisa: Math.round(Number(mrp) * 100),
            costPricePaisa: Math.round(Number(costPrice) * 100),
            status: "ACTIVE",
          }),
        });
      }

      return apiRequest(`/admin/${module}${editingId ? `/${editingId}` : ""}`, {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify({ name: name.trim(), slug }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", module] });
      toast.success(`${catalogName} ${editingId ? "updated" : "created"}`);
      setDialogOpen(false);
      setEditingId(null);
      setName("");
      setSku("");
      setCategoryId("");
      setBrandId("");
      setPrice("");
      setMrp("");
      setCostPrice("");
    },
    onError: (createError) => {
      toast.error(
        createError instanceof Error
          ? createError.message
          : `Unable to save ${title.toLowerCase()}`,
      );
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (row: ModuleRow) => apiRequest(`/admin/${module}/${row.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-module", module] });
      toast.success(`${catalogName} archived`);
      setArchiveTarget(null);
    },
    onError: (archiveError) => {
      toast.error(
        archiveError instanceof Error
          ? archiveError.message
          : `Unable to archive ${catalogName.toLowerCase()}`,
      );
    },
  });

  const catalogName =
    module === "categories" ? "Category" : module === "brands" ? "Brand" : "Product";

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSku("");
    setCategoryId("");
    setBrandId("");
    setPrice("");
    setMrp("");
    setCostPrice("");
  };

  const openCreateDialog = () => {
    resetForm();
    setDialogOpen(true);
  };

  const openEditDialog = async (row: ModuleRow) => {
    setEditingId(row.id);
    setDialogOpen(true);
    try {
      const record = await apiRequest<Record<string, unknown>>(`/admin/${module}/${row.id}`);
      const recordCategory = record.categoryId;
      const recordBrand = record.brandId;
      const referenceId = (value: unknown) =>
        typeof value === "string"
          ? value
          : value && typeof value === "object" && "_id" in value
            ? String(value._id)
            : "";
      setName(typeof record.name === "string" ? record.name : "");
      setSku(typeof record.sku === "string" ? record.sku : "");
      setCategoryId(referenceId(recordCategory));
      setBrandId(referenceId(recordBrand));
      setPrice(typeof record.pricePaisa === "number" ? String(record.pricePaisa / 100) : "");
      setMrp(typeof record.mrpPaisa === "number" ? String(record.mrpPaisa / 100) : "");
      setCostPrice(
        typeof record.costPricePaisa === "number" ? String(record.costPricePaisa / 100) : "",
      );
    } catch (loadError) {
      setDialogOpen(false);
      setEditingId(null);
      toast.error(
        loadError instanceof Error
          ? loadError.message
          : `Unable to load ${catalogName.toLowerCase()}`,
      );
    }
  };

  const handleCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveMutation.mutate();
  };

  const handleExport = () => {
    downloadCsv(
      `${module}.csv`,
      ["Name", "Details", "Summary", "Status"],
      data.map((row) => [row.name, row.detail, row.meta, row.status]),
    );
  };

  const createDisabled = useMemo(() => {
    if (!name.trim()) return true;
    if (module === "products") {
      return (
        !sku.trim() ||
        !categoryId ||
        !brandId ||
        !price ||
        !mrp ||
        !costPrice ||
        catalogOptions.isLoading ||
        Boolean(catalogOptions.error)
      );
    }
    return false;
  }, [
    brandId,
    categoryId,
    catalogOptions.error,
    catalogOptions.isLoading,
    costPrice,
    module,
    mrp,
    name,
    price,
    sku,
  ]);

  const tableColumns: ColumnDef<ModuleRow>[] = supportsCreate
    ? [
        ...columns,
        {
          id: "actions",
          header: "Actions",
          cell: ({ row }) => (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                aria-label={`Edit ${row.original.name}`}
                onClick={() => void openEditDialog(row.original)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
              <Button
                type="button"
                size="sm"
                variant="danger"
                aria-label={`Archive ${row.original.name}`}
                onClick={() => setArchiveTarget(row.original)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Archive
              </Button>
            </div>
          ),
        },
      ]
    : columns;

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          <>
            <Button variant="secondary" onClick={handleExport} disabled={isPending || !data.length}>
              Export CSV
            </Button>
            {supportsCreate ? <Button onClick={openCreateDialog}>{actionLabel}</Button> : null}
            {module === "inventory" ? (
              <Button onClick={() => setInventoryDialogOpen(true)}>{actionLabel}</Button>
            ) : null}
          </>
        }
      />
      {isPending ? (
        <LoadingState label={`Loading ${title.toLowerCase()}`} />
      ) : error ? (
        <ErrorState
          title={`Could not load ${title.toLowerCase()}`}
          description={error.message}
          onRetry={() => void refetch()}
        />
      ) : (
        <DataTable
          columns={tableColumns}
          data={data}
          searchablePlaceholder={`Search ${title.toLowerCase()}`}
        />
      )}
      {supportsCreate ? (
        <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-32px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] p-6 shadow-[0_20px_48px_rgba(20,33,26,.16)]">
              <Dialog.Title className="text-lg font-semibold">
                {editingId ? `Edit ${catalogName.toLowerCase()}` : actionLabel}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                {editingId
                  ? `Update this ${catalogName.toLowerCase()} in the live catalog.`
                  : "Add a record to the live Rasad catalog."}
              </Dialog.Description>
              {catalogOptions.error ? (
                <p className="mt-4 text-sm text-[var(--danger)]">
                  Could not load categories and brands: {catalogOptions.error.message}
                </p>
              ) : null}
              <form className="mt-5 space-y-4" onSubmit={handleCreate}>
                <label className="block space-y-1.5 text-sm">
                  <span>Name</span>
                  <Input value={name} onChange={(event) => setName(event.target.value)} required />
                </label>
                {module === "products" ? (
                  <>
                    <label className="block space-y-1.5 text-sm">
                      <span>SKU</span>
                      <Input
                        value={sku}
                        onChange={(event) => setSku(event.target.value)}
                        required
                      />
                    </label>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block space-y-1.5 text-sm">
                        <span>Category</span>
                        <select
                          className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                          value={categoryId}
                          onChange={(event) => setCategoryId(event.target.value)}
                          required
                          disabled={catalogOptions.isLoading || Boolean(catalogOptions.error)}
                        >
                          <option value="">Select category</option>
                          {catalogOptions.data?.categories.map((category) => (
                            <option key={category._id} value={category._id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1.5 text-sm">
                        <span>Brand</span>
                        <select
                          className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                          value={brandId}
                          onChange={(event) => setBrandId(event.target.value)}
                          required
                          disabled={catalogOptions.isLoading || Boolean(catalogOptions.error)}
                        >
                          <option value="">Select brand</option>
                          {catalogOptions.data?.brands.map((brand) => (
                            <option key={brand._id} value={brand._id}>
                              {brand.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="block space-y-1.5 text-sm">
                        <span>Price (PKR)</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={price}
                          onChange={(event) => setPrice(event.target.value)}
                          required
                        />
                      </label>
                      <label className="block space-y-1.5 text-sm">
                        <span>MRP (PKR)</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={mrp}
                          onChange={(event) => setMrp(event.target.value)}
                          required
                        />
                      </label>
                      <label className="block space-y-1.5 text-sm">
                        <span>Cost (PKR)</span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={costPrice}
                          onChange={(event) => setCostPrice(event.target.value)}
                          required
                        />
                      </label>
                    </div>
                  </>
                ) : null}
                <div className="flex justify-end gap-2 pt-2">
                  <Dialog.Close asChild>
                    <Button type="button" variant="secondary">
                      Cancel
                    </Button>
                  </Dialog.Close>
                  <Button type="submit" disabled={createDisabled || saveMutation.isPending}>
                    {saveMutation.isPending ? "Saving..." : editingId ? "Save changes" : "Save"}
                  </Button>
                </div>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}
      <ConfirmDialog
        open={archiveTarget !== null}
        title={`Archive ${catalogName.toLowerCase()}?`}
        description={
          archiveTarget ? `${archiveTarget.name} will be removed from the active catalog.` : ""
        }
        confirmLabel={archiveMutation.isPending ? "Archiving..." : "Archive"}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        onConfirm={() => {
          if (archiveTarget) archiveMutation.mutate(archiveTarget);
        }}
      />
      {module === "inventory" ? (
        <InventoryAdjustmentDialog
          open={inventoryDialogOpen}
          onOpenChange={setInventoryDialogOpen}
        />
      ) : null}
    </>
  );
}
