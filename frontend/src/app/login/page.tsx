"use client";

import { useState } from "react";
import Link from "next/link";

export default function LoginPage() {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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

          <form onSubmit={(e) => e.preventDefault()}>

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
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-3 font-semibold transition cursor-pointer"
            >
              Sign In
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