import type { ApiResult, ApiService } from "./service-interface";

export class MockApiService implements ApiService {
  async health(): Promise<ApiResult<{ status: "ok" }>> {
    await Promise.resolve();
    return { ok: true, data: { status: "ok" } };
  }
}

export const mockApiService = new MockApiService();
