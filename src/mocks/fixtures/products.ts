export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  status: "Active" | "Draft" | "Archived";
}

export const products: ProductRow[] = [
  {
    id: "P-1001",
    name: "Basmati Rice 5kg",
    sku: "RIC-BAS-5",
    category: "Rice & Grains",
    price: 2250,
    stock: 184,
    status: "Active",
  },
  {
    id: "P-1002",
    name: "Cooking Oil 3L",
    sku: "OIL-SUN-3",
    category: "Cooking Oil",
    price: 1480,
    stock: 42,
    status: "Active",
  },
  {
    id: "P-1003",
    name: "Full Cream Milk 1L",
    sku: "MLK-FCR-1",
    category: "Dairy",
    price: 285,
    stock: 8,
    status: "Active",
  },
  {
    id: "P-1004",
    name: "Premium Tea 900g",
    sku: "TEA-PRE-900",
    category: "Tea & Coffee",
    price: 1950,
    stock: 76,
    status: "Active",
  },
  {
    id: "P-1005",
    name: "White Sugar 2kg",
    sku: "SGR-WHT-2",
    category: "Sugar",
    price: 390,
    stock: 0,
    status: "Draft",
  },
];
