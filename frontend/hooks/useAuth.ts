"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import { useRouter } from "next/navigation";

import {
  getCurrentUser,
  getDashboardRoute,
  getTokenRemainingTime,
  logout,
  AUTH_CHANGE_EVENT,
  type AuthUser,
  type UserRole,
} from "../lib/auth";

// ================= HOOK OPTIONS =================

interface AuthOptions {

  required?: boolean;

  requiredRole?: UserRole;

}

// ================= AUTHENTICATION HOOK =================

export function useAuth({

  required = true,

  requiredRole,

}: AuthOptions = {}) {

  const router = useRouter();

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [loading, setLoading] =
    useState(true);

  // ================= AUTH VALIDATION =================

  const checkAuth = useCallback(() => {

    const currentUser = getCurrentUser();

    if (!currentUser) {

      setUser(null);

      setLoading(false);

      if (required || requiredRole) {

        router.replace("/login");

      }

      return;

    }

    if (
      requiredRole &&
      currentUser.role !== requiredRole
    ) {

      setUser(null);

      setLoading(false);

      router.replace(
        getDashboardRoute(currentUser.role)
      );

      return;

    }

    setUser(currentUser);

    setLoading(false);

  }, [

    required,

    requiredRole,

    router,

  ]);

  // ================= AUTH MONITORING =================

  useEffect(() => {

    let expiryTimer: number | undefined;

    function refreshAuth() {

      window.clearTimeout(expiryTimer);

      checkAuth();

      const remainingTime =
        getTokenRemainingTime();

      if (remainingTime > 0) {

        expiryTimer = window.setTimeout(

          refreshAuth,

          Math.min(remainingTime + 100, 2147483647)

        );

      }

    }

    refreshAuth();

    const interval = window.setInterval(

      refreshAuth,

      5000

    );

    window.addEventListener(

      "focus",

      refreshAuth

    );

    window.addEventListener(

      AUTH_CHANGE_EVENT,

      refreshAuth

    );

    document.addEventListener(

      "visibilitychange",

      refreshAuth

    );

    return () => {

      window.clearInterval(interval);

      window.clearTimeout(expiryTimer);

      window.removeEventListener(

        "focus",

        refreshAuth

      );

      window.removeEventListener(

        AUTH_CHANGE_EVENT,

        refreshAuth

      );

      document.removeEventListener(

        "visibilitychange",

        refreshAuth

      );

    };

  }, [checkAuth]);

  // ================= HANDLE LOGOUT =================

  const handleLogout = useCallback(() => {

    logout();

    setUser(null);

    router.replace("/login");

  }, [router]);

  // ================= RETURN AUTH DATA =================

  return {

    user,

    loading,

    authenticated: user !== null,

    isMentor: user?.role === "MENTOR",

    isStudent: user?.role === "STUDENT",

    logout: handleLogout,

    refreshAuth: checkAuth,

  };

}