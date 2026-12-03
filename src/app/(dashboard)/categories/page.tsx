import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="categories"
      title="Categories"
      description="Organize the catalog with category hierarchy and status."
      actionLabel="Add category"
    />
  );
}
