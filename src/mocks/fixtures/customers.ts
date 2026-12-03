export interface CustomerRow {
  id: string;
  name: string;
  type: "B2B" | "B2C";
  city: string;
  phone: string;
  credit: number;
  status: "Verified" | "Pending" | "Blocked";
}

export const customers: CustomerRow[] = [
  {
    id: "C-204",
    name: "Al-Falah Traders",
    type: "B2B",
    city: "Karachi",
    phone: "+92 321 4567890",
    credit: 50000,
    status: "Verified",
  },
  {
    id: "C-203",
    name: "Ayesha Bakery",
    type: "B2B",
    city: "Lahore",
    phone: "+92 300 1234567",
    credit: 25000,
    status: "Verified",
  },
  {
    id: "C-202",
    name: "Fatima Household",
    type: "B2C",
    city: "Islamabad",
    phone: "+92 333 7654321",
    credit: 0,
    status: "Verified",
  },
  {
    id: "C-201",
    name: "Sana General Store",
    type: "B2B",
    city: "Faisalabad",
    phone: "+92 301 2345678",
    credit: 15000,
    status: "Pending",
  },
];
