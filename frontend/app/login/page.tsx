"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {

  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Login API Integration
  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {

    e.preventDefault();

    setLoading(true);
    setError("");

    try {

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/login`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      if (response.status === 401) {
        setError("Invalid email or password.");
        return;
      }

      if (!response.ok) {
        setError("Login failed. Please try again.");
        return;
      }

      const data = await response.json();

      if (
        !data.token ||
        !["MENTOR", "STUDENT"].includes(data.role)
      ) {
        setError("Invalid response from server.");
        return;
      }

      // Store JWT token
      sessionStorage.setItem("token", data.token);

      // Store logged-in user details
      sessionStorage.setItem(
        "user",
        JSON.stringify({
          id: data.id,
          name: data.name,
          email: data.email,
          role: data.role,
        })
      );

      // Role-based redirection
      if (data.role === "MENTOR") {

        router.replace("/mentor/dashboard");

      } else {

        router.replace("/student/dashboard");

      }

    } catch {

      setError("Cannot connect to backend server.");

    } finally {

      setLoading(false);

    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center px-4">

      <div className="w-full max-w-md">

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

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

          <h2 className="text-xl font-semibold mb-6">
            Sign in to your account
          </h2>

          <form onSubmit={handleLogin}>

            {error && (
              <div
                role="alert"
                className="bg-red-500/10 border border-red-500 text-red-400 rounded-lg p-3 mb-5"
              >
                {error}
              </div>
            )}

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
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 outline-none focus:border-indigo-500 mb-5"
            />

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
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pr-16 outline-none focus:border-indigo-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-sm text-slate-400 hover:text-white"
              >
                {showPassword ? "Hide" : "Show"}
              </button>

            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-3 font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>

          </form>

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

        <p className="text-center text-xs text-slate-500 mt-8">
          MentorConnect · Your journey starts here
        </p>

      </div>

    </main>
  );
}