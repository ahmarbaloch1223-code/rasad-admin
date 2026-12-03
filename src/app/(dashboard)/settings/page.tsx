import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="settings"
      title="Settings"
      description="Configure business profile, charges, zones, tax, and integrations."
      actionLabel="Add setting"
    />
  );
}
