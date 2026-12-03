import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="audit-logs"
      title="Audit Logs"
      description="Review who changed operational data and when."
      actionLabel="Export logs"
    />
  );
}
