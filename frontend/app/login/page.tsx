
"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import type { FormEvent } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiPost, ApiError } from "../../lib/api";

import {
  getCurrentUser,
  saveAuthSession,
  getDashboardRoute,
  AUTH_CHANGE_EVENT,
  type LoginResponse,
} from "../../lib/auth";

import LoadingScreen from "../../components/LoadingScreen";

// ================= AUTHENTICATION SNAPSHOT =================

function subscribeToAuth(callback: () => void) {

  window.addEventListener(
    AUTH_CHANGE_EVENT,
    callback
  );

  window.addEventListener(
    "storage",
    callback
  );

  window.addEventListener(
    "focus",
    callback
  );

  return () => {

    window.removeEventListener(
      AUTH_CHANGE_EVENT,
      callback
    );

    window.removeEventListener(
      "storage",
      callback
    );

    window.removeEventListener(
      "focus",
      callback
    );

  };

}

function getAuthSnapshot(): string {

  return JSON.stringify([
    sessionStorage.getItem("token"),
    sessionStorage.getItem("user"),
  ]);

}

function getServerAuthSnapshot(): null {

  return null;

}

// ================= LOGIN PAGE =================

export default function LoginPage() {

  const router = useRouter();

  // ================= FORM STATES =================

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  // ================= AUTHENTICATION STATES =================

  const [checkedSnapshot, setCheckedSnapshot] =
    useState<string | null>(null);

  const [redirecting, setRedirecting] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  const authSnapshot = useSyncExternalStore(
    subscribeToAuth,
    getAuthSnapshot,
    getServerAuthSnapshot
  );

  const checkingAuth =
    authSnapshot === null ||
    checkedSnapshot !== authSnapshot;

  // ================= CHECK EXISTING LOGIN =================

  useEffect(() => {

    if (authSnapshot === null) return;

    const timer = window.setTimeout(() => {

      const currentUser = getCurrentUser();

      if (currentUser) {

        setRedirecting(true);

        router.replace(
          getDashboardRoute(currentUser.role)
        );

        return;

      }

      setRedirecting(false);

      setLoading(false);

      submittingRef.current = false;

      setCheckedSnapshot(getAuthSnapshot());

    }, 0);

    return () => {

      window.clearTimeout(timer);

    };

  }, [authSnapshot, router]);

  // ================= LOGIN HANDLER =================

  const handleLogin = async (
    e: FormEvent<HTMLFormElement>
  ) => {

    e.preventDefault();

    if (
      submittingRef.current ||
      checkingAuth ||
      redirecting
    ) {
      return;
    }

    setError("");

    const normalizedEmail = email.trim();

    // ================= FORM VALIDATION =================

    if (!normalizedEmail || !password) {

      setError(
        "Please enter your email and password."
      );

      return;

    }

    submittingRef.current = true;

    setLoading(true);

    let loginSuccessful = false;

    try {

      // ================= LOGIN API REQUEST =================

      const data = await apiPost<LoginResponse>(
        "/api/auth/login",
        {
          email: normalizedEmail,
          password,
        },
        {
          authenticated: false,
        }
      );

      // ================= SAVE AUTHENTICATION =================

      try {

        saveAuthSession(data);

      } catch {

        setError(
          "Unable to establish a valid login session. Please try again."
        );

        return;

      }

      // ================= ROLE-BASED REDIRECTION =================

      loginSuccessful = true;

      setRedirecting(true);

      setPassword("");

      router.replace(
        getDashboardRoute(data.role)
      );

    } catch (error) {

      // ================= ERROR HANDLING =================

      if (error instanceof ApiError) {

        switch (error.status) {

          case 400:

            setError(
              "Please enter valid login credentials."
            );

            break;

          case 401:

            setError("Invalid email or password.");

            break;

          case 403:

            setError(
              "Access denied. Unable to sign in."
            );

            break;

          case 429:

            setError(
              "Too many login attempts. Please try again later."
            );

            break;

          case 0:

            setError(
              "Cannot connect to backend server."
            );

            break;

          default:

            setError(
              "Login failed. Please try again."
            );

        }

      } else {

        setError(
          "Something went wrong. Please try again."
        );

      }

    } finally {

      if (!loginSuccessful) {

        submittingRef.current = false;

        setLoading(false);

      }

    }

  };

  // ================= AUTHENTICATION LOADING =================

  if (checkingAuth || redirecting) {

    return (

      <LoadingScreen
        title={
          redirecting
            ? "Opening your dashboard..."
            : "Loading MentorConnect..."
        }
        message="Please wait a moment."
        fullScreen={true}
      />

    );

  }

  // ================= LOGIN UI =================

  return (

    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-4">

      <div className="w-full max-w-md">

        {/* ================= HEADER ================= */}

        <div className="text-center mb-8">

          <h1 className="text-3xl font-bold text-indigo-400">
            MentorConnect
          </h1>

          <h2 className="text-3xl font-bold mt-6">
            Welcome back
          </h2>

          <p className="text-slate-400 mt-2">
            Learn. Connect. Grow together.
          </p>

        </div>

        {/* ================= LOGIN CARD ================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

          <h2 className="text-xl font-semibold mb-6">
            Sign in to your account
          </h2>

          <form
            onSubmit={handleLogin}
            aria-busy={loading}
          >

            {/* ================= ERROR MESSAGE ================= */}

            {error && (

              <div
                role="alert"
                className="bg-red-500/10 border border-red-500 text-red-400 rounded-lg p-3 mb-5"
              >

                {error}

              </div>

            )}

            {/* ================= EMAIL ================= */}

            <label
              htmlFor="email"
              className="block text-sm text-slate-300 mb-2"
            >
              Email address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => {

                setEmail(e.target.value);

                setError("");

              }}
              placeholder="Enter your email"
              autoComplete="email"
              required
              disabled={loading}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5 disabled:opacity-50 disabled:cursor-not-allowed"
            />

            {/* ================= PASSWORD ================= */}

            <label
              htmlFor="password"
              className="block text-sm text-slate-300 mb-2"
            >
              Password
            </label>

            <div className="relative mb-6">

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {

                  setPassword(e.target.value);

                  setError("");

                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                disabled={loading}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pr-16 outline-none focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (previous) => !previous
                  )
                }
                disabled={loading}
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                aria-pressed={showPassword}
                className="absolute right-3 top-3 text-sm text-slate-400 hover:text-white disabled:opacity-50"
              >

                {showPassword ? "Hide" : "Show"}

              </button>

            </div>

            {/* ================= SIGN IN BUTTON ================= */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-3 font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >

              {loading ? "Signing In..." : "Sign In"}

            </button>

          </form>

          {/* ================= REGISTER LINK ================= */}

          <p className="text-center text-sm text-slate-400 mt-6">

            Don&apos;t have an account?{" "}

            <Link
              href="/register"
              className="text-indigo-400 hover:underline"
            >

              Create account

            </Link>

          </p>

        </div>

        {/* ================= FOOTER ================= */}

        <p className="text-center text-xs text-slate-500 mt-8">

          MentorConnect · Your journey starts here

        </p>

      </div>

    </main>

  );

}
