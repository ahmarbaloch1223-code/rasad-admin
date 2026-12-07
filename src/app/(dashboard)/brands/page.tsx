import { ModuleListPage } from "@/features/common/module-list-page";

export const instant = false;

export default function Page() {
  return (
    <ModuleListPage
      module="brands"
      title="Brands"
      description="Manage supplier and product brand records."
      actionLabel="Add brand"
    />
  );
}
