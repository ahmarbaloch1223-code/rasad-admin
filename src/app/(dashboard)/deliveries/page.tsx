import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="deliveries"
      title="Deliveries"
      description="Track active deliveries and proof-of-delivery status."
      actionLabel="Create delivery"
    />
  );
}
