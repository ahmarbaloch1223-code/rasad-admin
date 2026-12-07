export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  meta?: Record<string, unknown>;
  error?: { code: string; message: string; details?: unknown };
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api/v1";

let refreshInFlight: Promise<void> | null = null;

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("rasad_access_token");
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("rasad_refresh_token");
}

export function setAdminTokens(accessToken: string, refreshToken: string): void {
  window.localStorage.setItem("rasad_access_token", accessToken);
  window.localStorage.setItem("rasad_refresh_token", refreshToken);
}

export function clearAdminTokens(): void {
  window.localStorage.removeItem("rasad_access_token");
  window.localStorage.removeItem("rasad_refresh_token");
}

async function readEnvelope<T>(response: Response): Promise<T> {
  let body: ApiEnvelope<T>;
  try {
    body = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error(
      response.ok
        ? "The server returned an invalid response"
        : `Request failed with status ${response.status}`,
    );
  }

  if (!response.ok || !body.success) {
    throw new Error(
      body.error?.message ?? `Request failed with status ${response.status}`,
    );
  }
  return body.data as T;
}

async function refreshAdminTokens(): Promise<void> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error("Session expired. Please sign in again.");

    try {
      const response = await fetch(`${API_BASE_URL}/admin/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      const tokens = await readEnvelope<TokenPair>(response);
      setAdminTokens(tokens.accessToken, tokens.refreshToken);
    } catch (error) {
      clearAdminTokens();
      throw new Error("Session expired. Please sign in again.", { cause: error });
    }
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

function isAuthEndpoint(path: string): boolean {
  return /^\/admin\/auth\/(login|refresh|logout|forgot-password|reset-password)/.test(
    path,
  );
}

async function sendRequest(path: string, options: RequestInit): Promise<Response> {
  const headers = new Headers(options.headers);
  if (
    options.body &&
    typeof FormData !== "undefined" &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await sendRequest(path, options);
  if (response.status === 401 && getRefreshToken() && !isAuthEndpoint(path)) {
    await refreshAdminTokens();
    return readEnvelope<T>(await sendRequest(path, options));
  }
  return readEnvelope<T>(response);
}
