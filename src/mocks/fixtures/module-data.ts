export interface ModuleRow {
  id: string;
  name: string;
  detail: string;
  status: "Active" | "Pending" | "Verified" | "Blocked" | "Scheduled" | "Draft";
  meta: string;
}

export const moduleData: Record<string, ModuleRow[]> = {
  categories: [
    {
      id: "CAT-01",
      name: "Rice & Grains",
      detail: "12 products",
      status: "Active",
      meta: "Sort 1",
    },
    { id: "CAT-02", name: "Cooking Oil", detail: "8 products", status: "Active", meta: "Sort 2" },
    { id: "CAT-03", name: "Dairy", detail: "18 products", status: "Active", meta: "Sort 3" },
  ],
  brands: [
    {
      id: "BR-01",
      name: "Kashmir",
      detail: "Premier grocery brand",
      status: "Active",
      meta: "42 products",
    },
    { id: "BR-02", name: "Mezan", detail: "Oil and fats", status: "Active", meta: "18 products" },
    {
      id: "BR-03",
      name: "Olper's",
      detail: "Dairy products",
      status: "Active",
      meta: "26 products",
    },
  ],
  inventory: [
    {
      id: "INV-01",
      name: "Basmati Rice 5kg",
      detail: "Central Warehouse Karachi",
      status: "Active",
      meta: "184 units",
    },
    {
      id: "INV-02",
      name: "Cooking Oil 3L",
      detail: "North Warehouse Lahore",
      status: "Pending",
      meta: "42 units",
    },
    {
      id: "INV-03",
      name: "Full Cream Milk 1L",
      detail: "Central Warehouse Karachi",
      status: "Blocked",
      meta: "8 units",
    },
  ],
  customers: [
    {
      id: "C-204",
      name: "Al-Falah Traders",
      detail: "Karachi • B2B",
      status: "Verified",
      meta: "PKR 50,000 credit",
    },
    {
      id: "C-203",
      name: "Ayesha Bakery",
      detail: "Lahore • B2B",
      status: "Verified",
      meta: "PKR 25,000 credit",
    },
    {
      id: "C-201",
      name: "Sana General Store",
      detail: "Faisalabad • B2B",
      status: "Pending",
      meta: "PKR 15,000 credit",
    },
  ],
  riders: [
    {
      id: "R-12",
      name: "Usman Ali",
      detail: "Karachi • Zone 1",
      status: "Active",
      meta: "5 deliveries",
    },
    {
      id: "R-08",
      name: "Bilal Hassan",
      detail: "Lahore • Zone 3",
      status: "Pending",
      meta: "2 deliveries",
    },
    {
      id: "R-15",
      name: "Saad Ahmed",
      detail: "Islamabad • Zone 2",
      status: "Active",
      meta: "7 deliveries",
    },
  ],
  deliveries: [
    {
      id: "DL-8821",
      name: "RS-10480",
      detail: "Hamza Store • F-10",
      status: "Active",
      meta: "Usman Ali",
    },
    {
      id: "DL-8820",
      name: "RS-10479",
      detail: "Nadia Households • Clifton",
      status: "Verified",
      meta: "Saad Ahmed",
    },
    {
      id: "DL-8819",
      name: "RS-10478",
      detail: "Mughal Darbar • DHA",
      status: "Pending",
      meta: "Unassigned",
    },
  ],
  payments: [
    {
      id: "TX-8821",
      name: "RS-10480",
      detail: "Visa ending 1082",
      status: "Verified",
      meta: "PKR 19,650",
    },
    {
      id: "TX-8820",
      name: "RS-10479",
      detail: "Cash on delivery",
      status: "Active",
      meta: "PKR 7,890",
    },
    {
      id: "TX-8819",
      name: "RS-10478",
      detail: "COD collection pending",
      status: "Pending",
      meta: "PKR 43,220",
    },
  ],
  promotions: [
    {
      id: "PROM-21",
      name: "EIDGROCERY",
      detail: "12% off • Min. PKR 3,000",
      status: "Active",
      meta: "284 uses",
    },
    {
      id: "PROM-20",
      name: "FREESHIP",
      detail: "Free delivery",
      status: "Scheduled",
      meta: "Starts 5 Dec",
    },
    { id: "PROM-19", name: "RAMZAN500", detail: "PKR 500 off", status: "Draft", meta: "0 uses" },
  ],
  banners: [
    {
      id: "BAN-04",
      name: "Winter Grocery",
      detail: "App home • Week 49",
      status: "Active",
      meta: "All cities",
    },
    {
      id: "BAN-03",
      name: "Free Delivery",
      detail: "B2B category page",
      status: "Scheduled",
      meta: "Dec 05–10",
    },
    {
      id: "BAN-02",
      name: "Payment Offer",
      detail: "Checkout screen",
      status: "Draft",
      meta: "Not live",
    },
  ],
  notifications: [
    {
      id: "NTF-109",
      name: "Order confirmed",
      detail: "Push • 18,420 customers",
      status: "Active",
      meta: "Sent 09:42",
    },
    {
      id: "NTF-108",
      name: "Weekend campaign",
      detail: "WhatsApp • Customer segment",
      status: "Scheduled",
      meta: "Sun 10:00",
    },
    {
      id: "NTF-107",
      name: "Low wallet balance",
      detail: "SMS • 1,240 customers",
      status: "Draft",
      meta: "Not scheduled",
    },
  ],
  reports: [
    {
      id: "RPT-09",
      name: "Sales summary",
      detail: "Dec 1–3 • All cities",
      status: "Active",
      meta: "PKR 1.18M",
    },
    {
      id: "RPT-08",
      name: "Delivery performance",
      detail: "Nov 27–Dec 3",
      status: "Active",
      meta: "94.2% delivered",
    },
    {
      id: "RPT-07",
      name: "Low stock report",
      detail: "All warehouses",
      status: "Pending",
      meta: "8 alerts",
    },
  ],
  support: [
    {
      id: "TK-481",
      name: "Missing item in order RS-10479",
      detail: "Nadia Households",
      status: "Pending",
      meta: "2m ago",
    },
    {
      id: "TK-480",
      name: "COD not collected",
      detail: "RS-10477",
      status: "Active",
      meta: "18m ago",
    },
    {
      id: "TK-479",
      name: "Wrong delivery address",
      detail: "Al-Falah Traders",
      status: "Verified",
      meta: "Closed",
    },
  ],
  staff: [
    {
      id: "ST-01",
      name: "Ahmed Khan",
      detail: "Super Admin",
      status: "Active",
      meta: "ahmed@rasad.pk",
    },
    {
      id: "ST-02",
      name: "Maha Iqbal",
      detail: "Operations",
      status: "Active",
      meta: "maha@rasad.pk",
    },
    {
      id: "ST-03",
      name: "Farhan Malik",
      detail: "Finance",
      status: "Pending",
      meta: "Invite sent",
    },
  ],
  "audit-logs": [
    {
      id: "AUD-8821",
      name: "Confirmed order RS-10481",
      detail: "Maha Iqbal • 09:41",
      status: "Active",
      meta: "Orders",
    },
    {
      id: "AUD-8820",
      name: "Adjusted stock P-1003",
      detail: "Usman Warehouse • 09:36",
      status: "Pending",
      meta: "Inventory",
    },
    {
      id: "AUD-8819",
      name: "Changed rider assignment",
      detail: "Ahmed Khan • 09:29",
      status: "Active",
      meta: "Deliveries",
    },
  ],
  settings: [
    {
      id: "SET-01",
      name: "Business profile",
      detail: "Rasad Retail Operations",
      status: "Active",
      meta: "Pakistan",
    },
    {
      id: "SET-02",
      name: "Delivery charges",
      detail: "City and zone pricing",
      status: "Active",
      meta: "PKR 150",
    },
    {
      id: "SET-03",
      name: "Payment methods",
      detail: "COD, Card, Wallet",
      status: "Active",
      meta: "3 enabled",
    },
  ],
};
