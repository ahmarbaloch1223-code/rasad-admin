"use client";

import { toast } from "sonner";

export function demonstrateToast() {
  toast.success("Changes saved", { description: "The Rasad record was updated successfully." });
}
