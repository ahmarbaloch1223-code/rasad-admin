export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; error: { message: string; code: string } };

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export interface ApiService {
  health(): Promise<ApiResult<{ status: "ok" }>>;
}
