import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="support"
      title="Support"
      description="Manage tickets and customer complaints."
      actionLabel="New ticket"
    />
  );
}
