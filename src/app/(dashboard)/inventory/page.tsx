import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="inventory"
      title="Inventory"
      description="Monitor stock across warehouses and low-stock thresholds."
      actionLabel="Adjust stock"
    />
  );
}
