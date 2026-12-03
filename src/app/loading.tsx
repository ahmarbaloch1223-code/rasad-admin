import { LoadingState } from "@/components/common/loading-state";

export default function Loading() {
  return (
    <main className="p-6">
      <LoadingState label="Loading dashboard" />
    </main>
  );
}
