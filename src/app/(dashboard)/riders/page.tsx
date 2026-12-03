import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="riders"
      title="Riders"
      description="Manage rider availability, assignments, and zones."
      actionLabel="Add rider"
    />
  );
}
