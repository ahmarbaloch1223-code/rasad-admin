import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="customers"
      title="Customers"
      description="Review B2B and B2C customer accounts, credit, and verification."
      actionLabel="Add customer"
    />
  );
}
