"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ErrorState } from "@/components/common/error-state";
import { LoadingState } from "@/components/common/loading-state";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";

interface BusinessSettings {
  name: string;
  currency: string;
  timezone: string;
  minimumOrderPaisa: number;
  deliveryChargePaisa: number;
  freeDeliveryFromPaisa: number;
}

interface SettingsRecord {
  _id: string;
  key: string;
  value: Partial<BusinessSettings>;
}

interface BusinessSettingsForm {
  name: string;
  currency: string;
  timezone: string;
  minimumOrder: string;
  deliveryCharge: string;
  freeDeliveryFrom: string;
}

const defaultSettings: BusinessSettings = {
  name: "",
  currency: "PKR",
  timezone: "Asia/Karachi",
  minimumOrderPaisa: 0,
  deliveryChargePaisa: 0,
  freeDeliveryFromPaisa: 0,
};

function toForm(settings: BusinessSettings): BusinessSettingsForm {
  return {
    name: settings.name,
    currency: settings.currency,
    timezone: settings.timezone,
    minimumOrder: String(settings.minimumOrderPaisa / 100),
    deliveryCharge: String(settings.deliveryChargePaisa / 100),
    freeDeliveryFrom: String(settings.freeDeliveryFromPaisa / 100),
  };
}

function toPaisa(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || !Number.isSafeInteger(Math.round(parsed * 100))) {
    throw new Error(`${label} must be a non-negative amount.`);
  }
  return Math.round(parsed * 100);
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<BusinessSettingsForm | null>(null);

  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => apiRequest<SettingsRecord[]>("/admin/settings"),
  });

  const businessRecord = settingsQuery.data?.find((setting) => setting.key === "business");
  const businessSettings: BusinessSettings | null = businessRecord
    ? {
        ...defaultSettings,
        ...businessRecord.value,
      }
    : null;
  const formValues = form ?? toForm(businessSettings ?? defaultSettings);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!formValues.name.trim()) throw new Error("Business name is required.");
      return apiRequest<SettingsRecord>("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          key: "business",
          value: {
            name: formValues.name.trim(),
            currency: formValues.currency.trim().toUpperCase(),
            timezone: formValues.timezone.trim(),
            minimumOrderPaisa: toPaisa(formValues.minimumOrder, "Minimum order"),
            deliveryChargePaisa: toPaisa(formValues.deliveryCharge, "Delivery charge"),
            freeDeliveryFromPaisa: toPaisa(
              formValues.freeDeliveryFrom,
              "Free-delivery threshold",
            ),
          },
        }),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Business settings saved");
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save settings");
    },
  });

  if (settingsQuery.isPending) return <LoadingState label="Loading business settings" />;
  if (settingsQuery.error) {
    return (
      <>
        <PageHeader
          title="Settings"
          description="Configure business identity, order minimums, and delivery charges."
        />
        <ErrorState
          title="Could not load settings"
          description={settingsQuery.error.message}
          onRetry={() => void settingsQuery.refetch()}
        />
      </>
    );
  }

  if (!businessRecord) {
    return (
      <>
        <PageHeader
          title="Settings"
          description="Configure business identity, order minimums, and delivery charges."
        />
        <ErrorState
          title="Business settings are not configured"
          description="The backend has no business settings record yet. Seed or configure it before editing."
          onRetry={() => void settingsQuery.refetch()}
        />
      </>
    );
  }

  const setField = (field: keyof BusinessSettingsForm, value: string) => {
    setForm((current) => ({ ...(current ?? formValues), [field]: value }));
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure business identity, order minimums, and delivery charges."
      />
      <form
        className="max-w-3xl space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          saveMutation.mutate();
        }}
      >
        <section className="space-y-4">
          <div>
            <h2 className="font-semibold">Business profile</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Identity and locale used by the Rasad service.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm sm:col-span-2">
              <span>Business name</span>
              <Input
                value={formValues.name}
                onChange={(event) => setField("name", event.target.value)}
                minLength={2}
                maxLength={100}
                required
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Currency code</span>
              <Input
                value={formValues.currency}
                onChange={(event) => setField("currency", event.target.value)}
                minLength={3}
                maxLength={3}
                required
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Timezone</span>
              <Input
                value={formValues.timezone}
                onChange={(event) => setField("timezone", event.target.value)}
                maxLength={100}
                required
              />
            </label>
          </div>
        </section>
        <section className="space-y-4 border-t border-[var(--border)] pt-5">
          <div>
            <h2 className="font-semibold">Order and delivery charges</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Values are entered in PKR and stored in paisa.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1.5 text-sm">
              <span>Minimum order (PKR)</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formValues.minimumOrder}
                onChange={(event) => setField("minimumOrder", event.target.value)}
                required
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Delivery charge (PKR)</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formValues.deliveryCharge}
                onChange={(event) => setField("deliveryCharge", event.target.value)}
                required
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              <span>Free delivery from (PKR)</span>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formValues.freeDeliveryFrom}
                onChange={(event) => setField("freeDeliveryFrom", event.target.value)}
                required
              />
            </label>
          </div>
        </section>
        <div className="flex justify-end border-t border-[var(--border)] pt-5">
          <Button type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </form>
    </>
  );
}
