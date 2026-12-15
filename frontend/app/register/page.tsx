"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {

  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("STUDENT");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Registration API Integration
  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {

    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/auth/register`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
          }),
        }
      );

      if (response.status === 409) {
        setError("Email is already registered.");
        return;
      }

      if (response.status === 400) {
        setError("Please enter valid registration details.");
        return;
      }

      if (!response.ok) {
        setError("Registration failed. Please try again.");
        return;
      }

      setSuccess("Account created successfully!");

      setTimeout(() => {
        router.push("/login");
      }, 1500);

    } catch {

      setError("Cannot connect to backend server.");

    } finally {

      setLoading(false);

    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-10">

      <div className="w-full max-w-md">

        <div className="text-center mb-8">

          <h1 className="text-3xl font-bold text-indigo-400">
            MentorConnect
          </h1>

          <h2 className="text-3xl font-bold mt-6">
            Create your account
          </h2>

          <p className="text-slate-400 mt-2">
            Start your learning journey today.
          </p>

        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">

          <form onSubmit={handleRegister}>

            {/* Error Message */}

            {error && (
              <div
                role="alert"
                className="bg-red-500/10 border border-red-500 text-red-400 rounded-lg p-3 mb-5"
              >
                {error}
              </div>
            )}

            {/* Success Message */}

            {success && (
              <div
                role="status"
                className="bg-green-500/10 border border-green-500 text-green-400 rounded-lg p-3 mb-5"
              >
                {success}
              </div>
            )}

            {/* Full Name */}

            <label htmlFor="name" className="block text-sm mb-2">
              Full name
            </label>

            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 mb-5 outline-none focus:border-indigo-500"
            />

            {/* Email */}

            <label htmlFor="email" className="block text-sm mb-2">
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
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 mb-5 outline-none focus:border-indigo-500"
            />

            {/* Password */}

            <label htmlFor="password" className="block text-sm mb-2">
              Password
            </label>

            <div className="relative mb-6">

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 pr-16 outline-none focus:border-indigo-500"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-sm text-slate-400"
              >
                {showPassword ? "Hide" : "Show"}
              </button>

            </div>

            {/* Role Selection */}

            <p className="text-sm mb-3">
              I want to join as
            </p>

            <div className="grid grid-cols-2 gap-3 mb-6">

              {/* Student */}

              <button
                type="button"
                onClick={() => setRole("STUDENT")}
                aria-pressed={role === "STUDENT"}
                className={`border rounded-xl p-4 cursor-pointer transition ${
                  role === "STUDENT"
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-slate-700 bg-slate-950"
                }`}
              >

                <div className="text-3xl mb-2">🎓</div>

                <div className="font-semibold">
                  Student
                </div>

                <div className="text-xs text-slate-400 mt-1">
                  Learn from mentors
                </div>

              </button>

              {/* Mentor */}

              <button
                type="button"
                onClick={() => setRole("MENTOR")}
                aria-pressed={role === "MENTOR"}
                className={`border rounded-xl p-4 cursor-pointer transition ${
                  role === "MENTOR"
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-slate-700 bg-slate-950"
                }`}
              >

                <div className="text-3xl mb-2">👨‍🏫</div>

                <div className="font-semibold">
                  Mentor
                </div>

                <div className="text-xs text-slate-400 mt-1">
                  Guide and teach students
                </div>

              </button>

            </div>

            {/* Create Account Button */}

            <button
              type="submit"
              disabled={loading || Boolean(success)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-lg py-3 font-semibold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>

          </form>

          <p className="text-center text-sm text-slate-400 mt-6">

            Already have an account?{" "}

            <Link
              href="/login"
              className="text-indigo-400 hover:underline"
            >
              Sign In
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