import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="reports"
      title="Reports"
      description="Build sales, inventory, customer, and delivery reports."
      actionLabel="Create report"
    />
  );
}
