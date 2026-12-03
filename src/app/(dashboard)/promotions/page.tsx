import { ModuleListPage } from "@/features/common/module-list-page";

export default function Page() {
  return (
    <ModuleListPage
      module="promotions"
      title="Promotions"
      description="Create promo codes, campaigns, and minimum-order rules."
      actionLabel="Create promotion"
    />
  );
}
