"use client";

import { create } from "zustand";
import {
  apiRequest,
  clearAdminTokens,
  getAccessToken,
  getRefreshToken,
  setAdminTokens,
} from "@/lib/api-client";

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  status: string;
  roles: string[];
  permissions: string[];
  twoFactorEnabled: boolean;
}

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
}

interface AuthState {
  profile: AdminProfile | null;
  authenticated: boolean;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  initialize: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (name: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  profile: null,
  authenticated: false,
  initializing: true,

  login: async (email, password) => {
    const tokens = await apiRequest<TokenPair>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setAdminTokens(tokens.accessToken, tokens.refreshToken);
    const profile = await apiRequest<AdminProfile>("/admin/me");
    set({ profile, authenticated: true, initializing: false });
  },

  initialize: async () => {
    if (!getAccessToken()) {
      set({ profile: null, authenticated: false, initializing: false });
      return;
    }
    try {
      const profile = await apiRequest<AdminProfile>("/admin/me");
      set({ profile, authenticated: true, initializing: false });
    } catch {
      try {
        await useAuthStore.getState().refresh();
      } catch {
        clearAdminTokens();
        set({ profile: null, authenticated: false, initializing: false });
      }
    }
  },

  refresh: async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) throw new Error("No refresh session");
    const tokens = await apiRequest<TokenPair>("/admin/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
    setAdminTokens(tokens.accessToken, tokens.refreshToken);
    const profile = await apiRequest<AdminProfile>("/admin/me");
    set({ profile, authenticated: true, initializing: false });
  },

  updateProfile: async (name) => {
    const profile = await apiRequest<AdminProfile>("/admin/me/profile", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    set({ profile });
  },

  changePassword: async (currentPassword, newPassword) => {
    await apiRequest<{ changed: boolean }>("/admin/me/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  logout: async () => {
    const refreshToken = getRefreshToken();
    if (refreshToken) {
      try {
        await apiRequest<unknown>("/admin/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        // Local logout remains valid even if the server session is unavailable.
      }
    }
    clearAdminTokens();
    set({ profile: null, authenticated: false, initializing: false });
  },
}));
