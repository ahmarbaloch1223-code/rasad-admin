import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="payments"
      title="Payments"
      description="Review transactions, settlements, COD, refunds, and ledgers."
      actionLabel="Record payment"
    />
  );
}
