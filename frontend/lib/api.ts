// ================= API CONFIGURATION =================

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080"
).replace(/\/+$/, "");

// ================= API ERROR =================

export class ApiError extends Error {

  constructor(
    message: string,
    public readonly status: number
  ) {

    super(message);

    this.name = "ApiError";

  }

}

// ================= GET AUTH TOKEN =================

export function getAuthToken(): string | null {

  if (typeof window === "undefined") {

    return null;

  }

  return sessionStorage.getItem("token");

}

// ================= CLEAR AUTH SESSION =================

export function clearAuthSession(): void {

  if (typeof window === "undefined") return;

  sessionStorage.removeItem("token");

  sessionStorage.removeItem("user");

}

// ================= REQUEST OPTIONS =================

interface ApiOptions extends RequestInit {

  authenticated?: boolean;

}

// ================= COMMON API REQUEST =================

export async function apiRequest<T>(

  endpoint: string,

  options: ApiOptions = {}

): Promise<T> {

  const {

    authenticated = true,

    ...requestOptions

  } = options;

  if (!endpoint.startsWith("/") ||
      endpoint.startsWith("//")) {

    throw new Error("Invalid API endpoint.");

  }

  const headers = new Headers(
    requestOptions.headers
  );

  headers.set("Accept", "application/json");

  if (authenticated) {

    const token = getAuthToken();

    if (!token) {

      throw new ApiError(
        "Please log in to continue.",
        401
      );

    }

    headers.set(
      "Authorization",
      `Bearer ${token}`
    );

  }

  if (

    typeof requestOptions.body === "string" &&

    !headers.has("Content-Type")

  ) {

    headers.set(
      "Content-Type",
      "application/json"
    );

  }

  let response: Response;

  try {

    response = await fetch(

      `${API_URL}${endpoint}`,

      {

        ...requestOptions,

        headers,

        cache: "no-store",

      }

    );

  } catch (error) {

    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {

      throw error;

    }

    throw new ApiError(

      "Unable to connect to the backend server.",

      0

    );

  }

  // ================= UNAUTHORIZED =================

  if (response.status === 401 && authenticated) {

    clearAuthSession();

    throw new ApiError(

      "Your session has expired. Please log in again.",

      401

    );

  }

  // ================= READ RESPONSE =================

  const contentType =
    response.headers.get("content-type") || "";

  const text = await response.text();

  let data: unknown = text || undefined;

  if (text && contentType.includes("json")) {

    try {

      data = JSON.parse(text);

    } catch {

      throw new ApiError(

        "Invalid server response.",

        response.status

      );

    }

  }

  // ================= HANDLE ERRORS =================

  if (!response.ok) {

    let message = `Request failed (${response.status}).`;

    if (response.status === 403) {

      message = "You do not have permission.";

    } else if (response.status === 404) {

      message = "Requested resource was not found.";

    }

    if (data && typeof data === "object") {

      const errorData =
        data as Record<string, unknown>;

      if (typeof errorData.message === "string") {

        message = errorData.message;

      }

    }

    throw new ApiError(

      message,

      response.status

    );

  }

  return data as T;

}

// ================= GET REQUEST =================

export function apiGet<T>(

  endpoint: string,

  options: ApiOptions = {}

): Promise<T> {

  return apiRequest<T>(endpoint, {

    ...options,

    method: "GET",

  });

}

// ================= POST REQUEST =================

export function apiPost<T>(

  endpoint: string,

  body?: unknown,

  options: ApiOptions = {}

): Promise<T> {

  return apiRequest<T>(endpoint, {

    ...options,

    method: "POST",

    body:
      body === undefined
        ? undefined
        : JSON.stringify(body),

  });

}

// ================= PUT REQUEST =================

export function apiPut<T>(

  endpoint: string,

  body?: unknown,

  options: ApiOptions = {}

): Promise<T> {

  return apiRequest<T>(endpoint, {

    ...options,

    method: "PUT",

    body:
      body === undefined
        ? undefined
        : JSON.stringify(body),

  });

}

// ================= DELETE REQUEST =================

export function apiDelete<T = void>(

  endpoint: string,

  options: ApiOptions = {}

): Promise<T> {

  return apiRequest<T>(endpoint, {

    ...options,

    method: "DELETE",

  });

}