"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Role = "MENTOR" | "STUDENT";

interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

interface DashboardProps {
  requiredRole: Role;
}

export default function ProtectedDashboard({
  requiredRole,
}: DashboardProps) {

  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    const controller = new AbortController();

    const verifyUser = async () => {

      const token = sessionStorage.getItem("token");
      const storedUser = sessionStorage.getItem("user");

      if (!token || !storedUser) {
        router.replace("/login");
        return;
      }

      try {

        const parsedUser: User = JSON.parse(storedUser);

        const endpoint =
          requiredRole === "MENTOR"
            ? "/api/mentor/test"
            : "/api/student/test";

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
            signal: controller.signal,
          }
        );

        if (response.status === 401) {

          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");

          router.replace("/login");
          return;
        }

        if (response.status === 403) {

          router.replace("/login");
          return;
        }

        if (!response.ok) {
          setError("Unable to verify your account.");
          return;
        }

        const data = await response.json();

        if (
          parsedUser.role !== requiredRole ||
          String(parsedUser.id) !== String(data.userId)
        ) {
          sessionStorage.removeItem("token");
          sessionStorage.removeItem("user");

          router.replace("/login");
          return;
        }

        setUser(parsedUser);

      } catch {

        if (!controller.signal.aborted) {
          setError("Unable to connect to the backend.");
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false);
        }

      }
    };

    verifyUser();

    return () => controller.abort();

  }, [router, requiredRole]);

  const handleLogout = () => {

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <p className="text-indigo-400">
          Verifying your account...
        </p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-4">

        <p className="text-red-400">{error}</p>

        <button
          onClick={handleLogout}
          className="bg-indigo-600 px-5 py-2 rounded-lg"
        >
          Back to Login
        </button>

      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">

      {/* Navigation Bar */}

      <nav className="border-b border-slate-800 bg-slate-900 px-6 py-4 flex items-center justify-between">

        <h1 className="text-2xl font-bold text-indigo-400">
          MentorConnect
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 px-5 py-2 rounded-lg transition cursor-pointer"
        >
          Logout
        </button>

      </nav>

      {/* Dashboard Content */}

      <section className="max-w-6xl mx-auto px-6 py-10">

        <h2 className="text-3xl font-bold">
          Welcome, {user.name}!
        </h2>

        <p className="text-slate-400 mt-2">
          {requiredRole === "MENTOR"
            ? "Manage your students and mentoring sessions."
            : "Connect with mentors and start learning."}
        </p>

        {/* Profile Card */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mt-8">

          <h3 className="text-xl font-semibold mb-5">
            Your Profile
          </h3>

          <div className="space-y-3">

            <p>
              <span className="text-slate-400">User ID: </span>
              {user.id}
            </p>

            <p>
              <span className="text-slate-400">Name: </span>
              {user.name}
            </p>

            <p className="break-all">
              <span className="text-slate-400">Email: </span>
              {user.email}
            </p>

            <p>
              <span className="text-slate-400">Role: </span>

              <span className="bg-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full text-sm">
                {user.role}
              </span>
            </p>

          </div>

        </div>

        {/* Dashboard Cards */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              {requiredRole === "MENTOR"
                ? "Total Students"
                : "Connected Mentors"}
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              Upcoming Sessions
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">

            <h3 className="text-slate-400">
              Completed Sessions
            </h3>

            <p className="text-3xl font-bold mt-3">0</p>

          </div>

        </div>

      </section>

    </main>
  );
}