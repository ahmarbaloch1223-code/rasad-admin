import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="notifications"
      title="Notifications"
      description="Compose push, SMS, and WhatsApp campaigns."
      actionLabel="New campaign"
    />
  );
}
