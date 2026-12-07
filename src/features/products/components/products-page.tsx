"use client";

import { ModuleListPage } from "@/features/common/module-list-page";

export function ProductsPage() {
  return (
    <ModuleListPage
      module="products"
      title="Products"
      description="Manage catalog, pricing, variants, and availability."
      actionLabel="Add product"
    />
  );
}
