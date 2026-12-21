import {
  getAuthToken,
  clearAuthSession,
} from "./api";

// ================= USER ROLE =================

export type UserRole = "MENTOR" | "STUDENT";

// ================= AUTHENTICATED USER =================

export interface AuthUser {

  id: number;

  name: string;

  email: string;

  role: UserRole;

}

// ================= LOGIN RESPONSE =================

export interface LoginResponse extends AuthUser {

  token: string;

}

// ================= JWT PAYLOAD =================

interface JwtPayload {

  sub?: string;

  role?: string;

  exp?: number;

}

// ================= AUTH EVENT =================

export const AUTH_CHANGE_EVENT =
  "mentorconnect-auth-change";

function notifyAuthChange(): void {

  if (typeof window !== "undefined") {

    window.dispatchEvent(
      new Event(AUTH_CHANGE_EVENT)
    );

  }

}

// ================= DECODE JWT =================

export function decodeToken(
  token: string
): JwtPayload | null {

  try {

    const parts = token.split(".");

    if (parts.length !== 3) {

      return null;

    }

    const base64 = parts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      "="
    );

    const bytes = Uint8Array.from(
      atob(padded),
      (character) => character.charCodeAt(0)
    );

    const payload = JSON.parse(
      new TextDecoder().decode(bytes)
    );

    if (!payload || typeof payload !== "object") {

      return null;

    }

    return payload as JwtPayload;

  } catch {

    return null;

  }

}

// ================= TOKEN EXPIRY =================

export function isTokenExpired(
  token: string
): boolean {

  const payload = decodeToken(token);

  if (
    !payload ||
    typeof payload.exp !== "number" ||
    !Number.isFinite(payload.exp)
  ) {

    return true;

  }

  return Date.now() >= payload.exp * 1000;

}

// ================= SAVE AUTH SESSION =================

export function saveAuthSession(
  response: LoginResponse
): void {

  if (typeof window === "undefined") return;

  const user: AuthUser = {

    id: response.id,

    name: response.name,

    email: response.email,

    role: response.role,

  };

  if (

    !Number.isSafeInteger(user.id) ||

    user.id <= 0 ||

    typeof user.name !== "string" ||

    typeof user.email !== "string" ||

    !["MENTOR", "STUDENT"].includes(user.role) ||

    typeof response.token !== "string" ||

    isTokenExpired(response.token)

  ) {

    throw new Error("Invalid login response.");

  }

  const payload = decodeToken(response.token);

  if (

    payload?.sub !== String(user.id) ||

    payload.role !== user.role

  ) {

    throw new Error("Invalid authentication details.");

  }

  sessionStorage.setItem(
    "token",
    response.token
  );

  sessionStorage.setItem(
    "user",
    JSON.stringify(user)
  );

  notifyAuthChange();

}

// ================= GET CURRENT USER =================

export function getCurrentUser(): AuthUser | null {

  if (typeof window === "undefined") {

    return null;

  }

  const token = getAuthToken();

  const storedUser =
    sessionStorage.getItem("user");

  if (!token || !storedUser || isTokenExpired(token)) {

    clearAuthSession();

    return null;

  }

  try {

    const user = JSON.parse(storedUser) as AuthUser;

    const payload = decodeToken(token);

    if (

      !user ||

      !Number.isSafeInteger(user.id) ||

      user.id <= 0 ||

      typeof user.name !== "string" ||

      typeof user.email !== "string" ||

      !["MENTOR", "STUDENT"].includes(user.role) ||

      payload?.sub !== String(user.id) ||

      payload.role !== user.role

    ) {

      clearAuthSession();

      return null;

    }

    return user;

  } catch {

    clearAuthSession();

    return null;

  }

}

// ================= CHECK AUTHENTICATION =================

export function isAuthenticated(): boolean {

  return getCurrentUser() !== null;

}

// ================= CHECK USER ROLE =================

export function hasRole(
  requiredRole: UserRole
): boolean {

  const user = getCurrentUser();

  return user?.role === requiredRole;

}

// ================= DASHBOARD ROUTE =================

export function getDashboardRoute(
  role: UserRole
): string {

  return role === "MENTOR"

    ? "/mentor/dashboard"

    : "/student/dashboard";

}

// ================= TOKEN REMAINING TIME =================

export function getTokenRemainingTime(): number {

  const token = getAuthToken();

  if (!token) return 0;

  const payload = decodeToken(token);

  if (
    typeof payload?.exp !== "number" ||
    !Number.isFinite(payload.exp)
  ) {

    return 0;

  }

  return Math.max(

    0,

    payload.exp * 1000 - Date.now()

  );

}

// ================= LOGOUT =================

export function logout(): void {

  clearAuthSession();

  notifyAuthChange();

}