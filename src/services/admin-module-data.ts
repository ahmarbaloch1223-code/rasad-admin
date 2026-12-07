import { apiRequest } from "@/lib/api-client";
import type { ModuleRow } from "@/mocks/fixtures/module-data";

const moduleEndpoints: Record<string, string> = {
  categories: "/admin/categories",
  brands: "/admin/brands",
  products: "/admin/products",
  inventory: "/admin/inventory",
  customers: "/admin/customers",
  riders: "/admin/riders",
  deliveries: "/admin/deliveries",
  payments: "/admin/payments",
  promotions: "/admin/promotions",
  banners: "/admin/banners",
  notifications: "/admin/notifications",
  reports: "/admin/reports/dashboard",
  support: "/admin/support/tickets",
  staff: "/admin/staff",
  "audit-logs": "/admin/audit-logs",
  settings: "/admin/settings",
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function valueText(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value instanceof Date) return value.toLocaleDateString();
  return "";
}

function nestedText(value: unknown, key: string): string {
  return isRecord(value) ? valueText(value[key]) : valueText(value);
}

function money(paisa: unknown): string {
  return typeof paisa === "number"
    ? `PKR ${(paisa / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`
    : "";
}

function statusLabel(value: unknown): string {
  const status = valueText(value);
  if (!status) return "Unknown";
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function rowsFrom(value: unknown): JsonRecord[] {
  if (Array.isArray(value)) return value.filter(isRecord);
  if (isRecord(value) && Array.isArray(value.items)) {
    return value.items.filter(isRecord);
  }
  return isRecord(value) ? [value] : [];
}

function rowFor(module: string, row: JsonRecord, index: number): ModuleRow {
  const id = valueText(row._id ?? row.id ?? row.key) || `${module}-${index}`;
  let name = valueText(row.name ?? row.title ?? row.code ?? row.subject);
  let detail = valueText(row.slug ?? row.description ?? row.category ?? row.action);
  let meta = "";
  let status = statusLabel(row.status);

  switch (module) {
    case "inventory": {
      name = nestedText(row.productId, "name") || "Product";
      detail = nestedText(row.warehouseId, "name");
      if (isRecord(row.warehouseId)) {
        const city = valueText(row.warehouseId.city);
        if (city && !detail.toLowerCase().includes(city.toLowerCase())) {
          detail = [detail, city].filter(Boolean).join(" • ");
        }
      }
      const available =
        typeof row.onHand === "number" && typeof row.reserved === "number"
          ? row.onHand - row.reserved
          : typeof row.onHand === "number"
            ? row.onHand
            : null;
      meta = available === null ? "" : `${available} units available`;
      status =
        available !== null &&
        typeof row.lowStockThreshold === "number" &&
        available <= row.lowStockThreshold
          ? "Low Stock"
          : "Active";
      break;
    }
    case "products":
      detail = [
        valueText(row.sku),
        nestedText(row.categoryId, "name") || valueText(row.categoryId),
      ]
        .filter(Boolean)
        .join(" • ");
      meta = money(row.pricePaisa);
      break;
    case "customers":
      name = valueText(row.businessName ?? row.name) || valueText(row.phone);
      detail = [valueText(row.phone), valueText(row.customerType)].filter(Boolean).join(" • ");
      meta = money(row.creditLimitPaisa);
      break;
    case "riders":
      detail = [valueText(row.phone), valueText(row.zoneId)].filter(Boolean).join(" • ");
      break;
    case "deliveries":
      name = nestedText(row.orderId, "number") || valueText(row.orderId);
      detail = nestedText(row.riderId, "name") || "Unassigned";
      break;
    case "payments":
      name = nestedText(row.orderId, "number") || valueText(row.orderId);
      detail = valueText(row.method);
      meta = money(row.amountPaisa);
      break;
    case "promotions":
      name = valueText(row.code);
      detail = `${valueText(row.type)}${typeof row.value === "number" ? ` • ${row.value}` : ""}`;
      meta = `${valueText(row.usageCount) || "0"} uses`;
      break;
    case "banners":
      detail = valueText(row.placement);
      meta = valueText(row.sortOrder) ? `Sort ${valueText(row.sortOrder)}` : "";
      break;
    case "notifications":
      detail = valueText(row.channel);
      meta = valueText(row.recipientCount)
        ? `${valueText(row.recipientCount)} recipients`
        : "";
      break;
    case "reports":
      name = "Sales summary";
      detail = `${valueText(row.periodDays)} day period`;
      meta = `${money(row.salesPaisa)} • ${valueText(row.orders)} orders • ${valueText(row.lowStockCount)} low stock`;
      status = "Available";
      break;
    case "support":
      detail = valueText(row.category);
      meta = valueText(row.createdAt);
      break;
    case "staff":
      detail = Array.isArray(row.roleIds) ? `${row.roleIds.length} roles` : "";
      meta = valueText(row.email);
      break;
    case "audit-logs":
      name = `${valueText(row.action)} ${valueText(row.entity)}`.trim();
      detail = valueText(row.actorId);
      meta = valueText(row.createdAt);
      break;
    case "settings":
      name = valueText(row.key);
      detail = isRecord(row.value) ? JSON.stringify(row.value) : valueText(row.value);
      status = "Configured";
      break;
    default:
      break;
  }

  return { id, name: name || id, detail: detail || "—", status, meta: meta || "—" };
}

export async function fetchAdminModuleRows(module: string): Promise<ModuleRow[]> {
  const endpoint = moduleEndpoints[module];
  if (!endpoint) throw new Error(`No live API is configured for ${module}`);
  const data = await apiRequest<unknown>(endpoint);
  return rowsFrom(data).map((row, index) => rowFor(module, row, index));
}
