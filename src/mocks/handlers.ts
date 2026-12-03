import { http, HttpResponse } from "msw";

export const handlers = [
  http.get("/api/health", () => HttpResponse.json({ status: "ok" })),
  http.get("/api/orders", () => HttpResponse.json({ items: [], page: 1, pageSize: 20, total: 0 })),
];
