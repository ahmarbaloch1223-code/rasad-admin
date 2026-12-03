import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="staff"
      title="Staff & Roles"
      description="Manage staff accounts and role-based permissions."
      actionLabel="Invite staff"
    />
  );
}
