import {
  Archive,
  BadgeIndianRupee,
  Boxes,
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  Megaphone,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Bell,
  Headphones,
  BarChart3,
  ShieldCheck,
  UserCog,
  UserRound,
} from "lucide-react";

export interface NavigationItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: "Operations",
    items: [
      { label: "Overview", href: "/", icon: LayoutDashboard },
      { label: "Orders", href: "/orders", icon: ShoppingCart, badge: 12 },
      { label: "Deliveries", href: "/deliveries", icon: Truck, badge: 5 },
      { label: "Riders", href: "/riders", icon: UserCog },
    ],
  },
  {
    label: "Catalog",
    items: [
      { label: "Products", href: "/products", icon: Package },
      { label: "Categories", href: "/categories", icon: Tags },
      { label: "Brands", href: "/brands", icon: Building2 },
      { label: "Inventory", href: "/inventory", icon: Boxes, badge: 8 },
    ],
  },
  {
    label: "Customers",
    items: [
      { label: "Customers", href: "/customers", icon: Users },
      { label: "Payments", href: "/payments", icon: BadgeIndianRupee },
      { label: "Promotions", href: "/promotions", icon: Megaphone },
      { label: "Notifications", href: "/notifications", icon: Bell },
    ],
  },
  {
    label: "Management",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Support", href: "/support", icon: Headphones, badge: 4 },
      { label: "Staff & Roles", href: "/staff", icon: ShieldCheck },
      { label: "Audit Logs", href: "/audit-logs", icon: ClipboardCheck },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export const profileNavigation = [
  { label: "My Profile", href: "/profile", icon: UserRound },
  { label: "Invoices", href: "/payments", icon: ReceiptText },
  { label: "Archive", href: "/archive", icon: Archive },
];
