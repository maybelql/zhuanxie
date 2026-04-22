"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { authApi, getStoredTokens } from "@/lib/api/client";

const PUBLIC_PATHS = ["/login", "/register"];

export function useAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, login, logout, setLoading, setUser } = useAuthStore();

  useEffect(() => {
    const tokens = getStoredTokens();
    if (tokens) {
      authApi.me()
        .then((u) => {
          login(u, tokens);
        })
        .catch(() => {
          logout();
        });
    } else {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated && !PUBLIC_PATHS.includes(pathname)) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  return { user, isAuthenticated, isLoading, logout };
}
